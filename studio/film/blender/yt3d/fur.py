"""Short plush fur as real hair curves, grown by geometry nodes on the body: strands start along the
surface normal, are combed back and down, bend under their own length, get a little noise and
frizz from Blender's bundled hair assets, taper to the tip and carry the body's colour."""
from pathlib import Path

import bpy

COMB = (-1.0, 0.0, -0.42)
POINTS_PER_STRAND = 7


class Fur:
    def __init__(self, body, material, density=60000.0, seed=3):
        self.body = body
        self.material = material
        self.density = density
        self.seed = seed

    def build(self):
        curves = bpy.data.hair_curves.new("fur")
        obj = bpy.data.objects.new("fur", curves)
        bpy.context.scene.collection.objects.link(obj)
        mod = obj.modifiers.new("fur", "NODES")
        mod.node_group = self._tree()
        obj.data.materials.append(self.material)
        return obj

    @staticmethod
    def _asset(name):
        if name not in bpy.data.node_groups:
            lib = Path(bpy.utils.system_resource("DATAFILES")) / "assets" / "nodes" / "procedural_hair_node_assets.blend"
            with bpy.data.libraries.load(str(lib)) as (src, dst):
                dst.node_groups = [name]
        return bpy.data.node_groups[name]

    def _tree(self):
        tree = bpy.data.node_groups.new("capybara_fur", "GeometryNodeTree")
        tree.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
        tree.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
        n, link = tree.nodes, tree.links.new
        out = n.new("NodeGroupOutput")

        info = n.new("GeometryNodeObjectInfo")
        info.transform_space = "RELATIVE"
        info.inputs["Object"].default_value = self.body
        fur_mask = self._named(n, "fur", "FLOAT")
        dist = n.new("GeometryNodeDistributePointsOnFaces")
        dist.distribute_method = "RANDOM"
        dist.inputs["Seed"].default_value = self.seed
        density = n.new("ShaderNodeMath")
        density.operation = "MULTIPLY"
        density.inputs[1].default_value = self.density
        link(fur_mask.outputs["Attribute"], density.inputs[0])
        link(density.outputs["Value"], dist.inputs["Density"])
        link(info.outputs["Geometry"], dist.inputs["Mesh"])

        normal = dist.outputs["Normal"]
        comb = self._vec(n, "VECTOR", COMB)
        dot = self._math(n, "DOT_PRODUCT", comb, normal)
        along = self._math(n, "SCALE", normal, None, scale=dot.outputs["Value"])
        tangent = self._math(n, "NORMALIZE", self._math(n, "SUBTRACT", comb, along.outputs["Vector"]).outputs["Vector"])
        lean = self._math(n, "SCALE", normal, None, scale=0.22)
        direction = self._math(n, "NORMALIZE", self._math(n, "ADD", lean.outputs["Vector"],
                                                          tangent.outputs["Vector"]).outputs["Vector"])
        align = n.new("FunctionNodeAlignRotationToVector")
        align.axis = "Z"
        link(direction.outputs["Vector"], align.inputs["Vector"])

        length = self._named(n, "len", "FLOAT")
        rand = n.new("FunctionNodeRandomValue")
        rand.data_type = "FLOAT"
        rand.inputs["Min"].default_value = 0.72
        rand.inputs["Max"].default_value = 1.25
        rand.inputs["Seed"].default_value = self.seed + 1
        hair_len = n.new("ShaderNodeMath")
        hair_len.operation = "MULTIPLY"
        link(length.outputs["Attribute"], hair_len.inputs[0])
        link(self._live(rand.outputs), hair_len.inputs[1])

        store_tan = self._store(n, "tan", "FLOAT_VECTOR", tangent.outputs["Vector"])
        store_len = self._store(n, "hl", "FLOAT", hair_len.outputs["Value"])
        link(dist.outputs["Points"], store_tan.inputs["Geometry"])
        link(store_tan.outputs["Geometry"], store_len.inputs["Geometry"])

        line = n.new("GeometryNodeCurvePrimitiveLine")
        line.inputs["End"].default_value = (0, 0, 1)
        resample = n.new("GeometryNodeResampleCurve")
        resample.inputs["Count"].default_value = POINTS_PER_STRAND
        link(line.outputs["Curve"], resample.inputs["Curve"])
        inst = n.new("GeometryNodeInstanceOnPoints")
        link(store_len.outputs["Geometry"], inst.inputs["Points"])
        link(resample.outputs["Curve"], inst.inputs["Instance"])
        link(align.outputs["Rotation"], inst.inputs["Rotation"])
        link(hair_len.outputs["Value"], inst.inputs["Scale"])
        real = n.new("GeometryNodeRealizeInstances")
        link(inst.outputs["Instances"], real.inputs["Geometry"])

        factor = n.new("GeometryNodeSplineParameter")
        square = n.new("ShaderNodeMath")
        square.operation = "POWER"
        square.inputs[1].default_value = 2.0
        link(factor.outputs["Factor"], square.inputs[0])
        tan_attr = self._named(n, "tan", "FLOAT_VECTOR")
        hl_attr = self._named(n, "hl", "FLOAT")
        bend = n.new("ShaderNodeMath")
        bend.operation = "MULTIPLY"
        link(square.outputs["Value"], bend.inputs[0])
        link(hl_attr.outputs["Attribute"], bend.inputs[1])
        comb_off = self._math(n, "SCALE", tan_attr.outputs["Attribute"], None, scale=None)
        k = n.new("ShaderNodeMath")
        k.operation = "MULTIPLY"
        k.inputs[1].default_value = 0.55
        link(bend.outputs["Value"], k.inputs[0])
        link(k.outputs["Value"], comb_off.inputs["Scale"])
        droop = self._math(n, "SCALE", self._vec(n, "VECTOR", (0, 0, -1)), None, scale=None)
        k2 = n.new("ShaderNodeMath")
        k2.operation = "MULTIPLY"
        k2.inputs[1].default_value = 0.10
        link(bend.outputs["Value"], k2.inputs[0])
        link(k2.outputs["Value"], droop.inputs["Scale"])
        offset = self._math(n, "ADD", comb_off.outputs["Vector"], droop.outputs["Vector"])
        setpos = n.new("GeometryNodeSetPosition")
        link(real.outputs["Geometry"], setpos.inputs["Geometry"])
        link(offset.outputs["Vector"], setpos.inputs["Offset"])

        noise = n.new("GeometryNodeGroup")
        noise.node_tree = self._asset("Hair Curves Noise")
        noise.inputs["Distance"].default_value = 0.0018
        noise.inputs["Scale"].default_value = 90.0
        link(setpos.outputs["Geometry"], noise.inputs["Geometry"])
        frizz = n.new("GeometryNodeGroup")
        frizz.node_tree = self._asset("Frizz Hair Curves")
        frizz.inputs["Distance"].default_value = 0.0009
        frizz.inputs["Factor"].default_value = 0.6
        link(noise.outputs["Geometry"], frizz.inputs["Geometry"])

        taper = n.new("ShaderNodeFloatCurve")
        curve = taper.mapping.curves[0]
        curve.points[0].location = (0.0, 1.0)
        curve.points[1].location = (1.0, 0.15)
        link(factor.outputs["Factor"], taper.inputs["Value"])
        radius = n.new("ShaderNodeMath")
        radius.operation = "MULTIPLY"
        radius.inputs[1].default_value = 0.0008
        link(taper.outputs["Value"], radius.inputs[0])
        set_radius = n.new("GeometryNodeSetCurveRadius")
        link(frizz.outputs["Geometry"], set_radius.inputs["Curve"])
        link(radius.outputs["Value"], set_radius.inputs["Radius"])
        material = n.new("GeometryNodeSetMaterial")
        material.inputs["Material"].default_value = self.material
        link(set_radius.outputs["Curve"], material.inputs["Geometry"])
        link(material.outputs["Geometry"], out.inputs["Geometry"])
        return tree

    @staticmethod
    def _live(sockets):
        return next(s for s in sockets if s.enabled)

    @staticmethod
    def _named(n, name, kind):
        node = n.new("GeometryNodeInputNamedAttribute")
        node.data_type = kind
        node.inputs["Name"].default_value = name
        return node

    @staticmethod
    def _store(n, name, kind, value):
        node = n.new("GeometryNodeStoreNamedAttribute")
        node.data_type = kind
        node.domain = "POINT"
        node.inputs["Name"].default_value = name
        n.id_data.links.new(value, node.inputs["Value"])
        return node

    @staticmethod
    def _vec(n, _, value):
        node = n.new("FunctionNodeInputVector")
        node.vector = value
        return node.outputs["Vector"]

    @staticmethod
    def _math(n, op, a, b=None, scale=None):
        node = n.new("ShaderNodeVectorMath")
        node.operation = op
        link = n.id_data.links.new
        link(a, node.inputs[0])
        if b is not None:
            link(b, node.inputs[1])
        if op == "SCALE" and scale is not None:
            if isinstance(scale, float):
                node.inputs["Scale"].default_value = scale
            else:
                link(scale, node.inputs["Scale"])
        return node
