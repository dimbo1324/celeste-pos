"""Physically based materials of the capybara: hair shader for the fur, skin under it, a wet eye under
a clear cornea, leathery nose, glossy nails and the soft white silicone of the brand ring."""
import bpy

from .shapes import Colour


class Materials:
    def __init__(self):
        self.skin = self._principled("skin", "#1E4BC8", rough=0.62, sss=0.08, tint=True)
        self.skin_dark = self._principled("skin_dark", "#0B1258", rough=0.45)
        self.lid = self._principled("lid", "#3F8FF5", rough=0.6, sss=0.12)
        self.ear_inner = self._principled("ear_inner", "#233A9E", rough=0.5, sss=0.25)
        self.eye = self._eye()
        self.cornea = self._glass("cornea")
        self.nose = self._principled("nose", "#0B1150", rough=0.55, coat=0.12, coat_rough=0.35)
        self.nostril = self._principled("nostril", "#03051A", rough=0.7)
        self.mouth = self._principled("mouth", "#070B33", rough=0.5)
        self.whisker = self._principled("whisker", "#0B1258", rough=0.3)
        self.nail = self._principled("nail", "#141A40", rough=0.22, coat=0.6, coat_rough=0.1)
        self.ring = self._principled("ring", "#F4F7FF", rough=0.32, sss=0.15, coat=0.35, coat_rough=0.2)
        self.fur = self._fur()

    def _new(self, name):
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        nodes = mat.node_tree.nodes
        bsdf = nodes.get("Principled BSDF")
        return mat, nodes, mat.node_tree.links, bsdf

    def _principled(self, name, colour, rough=0.5, sss=0.0, coat=0.0, coat_rough=0.1, tint=False):
        mat, nodes, links, bsdf = self._new(name)
        bsdf.inputs["Base Color"].default_value = Colour.linear(colour)
        bsdf.inputs["Roughness"].default_value = rough
        if sss:
            bsdf.inputs["Subsurface Weight"].default_value = sss
            bsdf.inputs["Subsurface Radius"].default_value = (0.02, 0.03, 0.06)
            bsdf.inputs["Subsurface Scale"].default_value = 0.05
        if coat:
            bsdf.inputs["Coat Weight"].default_value = coat
            bsdf.inputs["Coat Roughness"].default_value = coat_rough
        if tint:
            attr = nodes.new("ShaderNodeAttribute")
            attr.attribute_name = "tint"
            dark = nodes.new("ShaderNodeHueSaturation")
            dark.inputs["Value"].default_value = 0.55
            links.new(attr.outputs["Color"], dark.inputs["Color"])
            links.new(dark.outputs["Color"], bsdf.inputs["Base Color"])
        return mat

    def _glass(self, name):
        mat, nodes, links, bsdf = self._new(name)
        bsdf.inputs["Base Color"].default_value = (1, 1, 1, 1)
        bsdf.inputs["Roughness"].default_value = 0.0
        bsdf.inputs["Transmission Weight"].default_value = 1.0
        bsdf.inputs["IOR"].default_value = 1.376
        return mat

    def _eye(self):
        """A dark brown iris around a black pupil, slightly glossy under the cornea."""
        mat, nodes, links, bsdf = self._new("eye")
        coords = nodes.new("ShaderNodeTexCoord")
        grad = nodes.new("ShaderNodeTexGradient")
        grad.gradient_type = "SPHERICAL"
        mapping = nodes.new("ShaderNodeMapping")
        mapping.inputs["Scale"].default_value = (1.6, 1.6, 1.6)
        ramp = nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.55
        ramp.color_ramp.elements[0].color = Colour.linear("#2A1A12")
        ramp.color_ramp.elements[1].position = 0.80
        ramp.color_ramp.elements[1].color = Colour.linear("#050505")
        links.new(coords.outputs["Object"], mapping.inputs["Vector"])
        links.new(mapping.outputs["Vector"], grad.inputs["Vector"])
        links.new(grad.outputs["Fac"], ramp.inputs["Fac"])
        links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
        bsdf.inputs["Roughness"].default_value = 0.3
        bsdf.inputs["Coat Weight"].default_value = 1.0
        bsdf.inputs["Coat Roughness"].default_value = 0.02
        bsdf.inputs["Coat IOR"].default_value = 1.376
        return mat

    def _fur(self):
        """Principled Hair (Chiang) with the colour painted on the body, varied a little per strand."""
        mat = bpy.data.materials.new("fur")
        mat.use_nodes = True
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        nodes.clear()
        out = nodes.new("ShaderNodeOutputMaterial")
        hair = nodes.new("ShaderNodeBsdfHairPrincipled")
        hair.model = "CHIANG"
        hair.parametrization = "COLOR"
        hair.inputs["Roughness"].default_value = 0.50
        hair.inputs["Radial Roughness"].default_value = 0.55
        hair.inputs["Coat"].default_value = 0.04
        hair.inputs["IOR"].default_value = 1.55
        attr = nodes.new("ShaderNodeAttribute")
        attr.attribute_name = "tint"
        info = nodes.new("ShaderNodeHairInfo")
        vary = nodes.new("ShaderNodeMapRange")
        vary.inputs["To Min"].default_value = 0.85
        vary.inputs["To Max"].default_value = 1.05
        links.new(info.outputs["Random"], vary.inputs["Value"])
        hsv = nodes.new("ShaderNodeHueSaturation")
        hsv.inputs["Saturation"].default_value = 1.18
        links.new(attr.outputs["Color"], hsv.inputs["Color"])
        links.new(vary.outputs["Result"], hsv.inputs["Value"])
        tip = nodes.new("ShaderNodeMix")
        tip.data_type = "RGBA"
        links.new(info.outputs["Intercept"], tip.inputs["Factor"])
        links.new(hsv.outputs["Color"], tip.inputs["A"])
        lighter = nodes.new("ShaderNodeHueSaturation")
        lighter.inputs["Value"].default_value = 1.08
        lighter.inputs["Saturation"].default_value = 0.9
        links.new(hsv.outputs["Color"], lighter.inputs["Color"])
        links.new(lighter.outputs["Color"], tip.inputs["B"])
        links.new(tip.outputs["Result"], hair.inputs["Color"])
        links.new(hair.outputs["BSDF"], out.inputs["Surface"])
        return mat
