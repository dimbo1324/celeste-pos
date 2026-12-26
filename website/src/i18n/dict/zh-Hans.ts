import type { Dictionary } from "../types.ts";

/** Chinese (Simplified). 你; a space between Chinese and Latin letters or digits. The thanks after
 * sending names no one: a given name alone would sound too familiar. */
const dict = {
  meta: {
    siteName: "Celeste POS",
    pages: {
      home: {
        title: "Celeste POS：微笑支付",
        description:
          "有了 Celeste POS，顾客在收银台刷脸、微笑就能付款。这是一个可运行的原型，服务器用 Go 编写，由一个小团队打造，首席架构师是德米特里·普里霍季科。",
      },
      how: {
        title: "工作原理 · Celeste POS",
        description:
          "从头到尾跟着一笔付款走一遍：收银台、终端、服务器和银行，以及服务器在点头之前要问的三个问题。",
      },
      security: {
        title: "安全 · Celeste POS",
        description:
          "试试用照片、不笑的脸或者空账户骗过 Celeste POS，再看看服务器会怎样处理你的脸。",
      },
      inside: {
        title: "技术 · Celeste POS",
        description: "四种语言，各有分工。Celeste POS 由哪些部分组成，运行它需要什么。",
      },
      contact: {
        title: "联系我 · Celeste POS",
        description:
          "想投资 Celeste POS、把它集成到你的产品里，或者想聘请德米特里·普里霍季科，都可以给他写信。",
      },
      notFound: {
        title: "页面不存在 · Celeste POS",
        description: "这个地址没有页面。",
      },
      pay: {
        title: "用你自己的微笑付款 · Celeste POS",
        description:
          "这部手机或这台电脑会变成一台 Celeste POS 终端。输入金额，对着摄像头微笑。这只是模拟：不会扣任何钱，画面也不会离开设备。",
      },
      privacy: {
        title: "你的数据 · Celeste POS",
        description: "本站收集什么、你的浏览器保存什么，以及哪些内容永远不会离开你的设备。",
      },
    },
  },
  a11y: {
    skip: "跳到正文",
    home: "Celeste POS 首页",
    mainNav: "主导航",
    menuOpen: "打开菜单",
    menuClose: "关闭菜单",
    language: "语言：{name}",
    themeToDark: "切换到深色主题",
    themeToLight: "切换到浅色主题",
  },
  nav: {
    home: "首页",
    how: "工作原理",
    security: "安全",
    inside: "技术",
  },
  cta: "联系我",
  theme: {
    light: "浅色",
    dark: "深色",
  },
  hero: {
    title: ["不用卡，不用手机。", "只需一个微笑。"],
    sub: "有了 Celeste POS，顾客在收银台刷脸、微笑，就能完成付款。这是一个可运行的原型，服务器用 Go 编写，由一个小团队打造。",
    hint: "向下拉这条线",
    play: "也可以抓起硬币，抛出去",
    harder: "再用力一点",
    handle: "向下拉这条线，用微笑付款",
    paid: "已付款。就是这么简单。",
    own: "现在用你自己的微笑试试",
    replay: "回到夜晚，再看一遍",
    toss: "抛硬币",
  },
  langs: {
    title: "Celeste POS 用什么语言编写",
    sample: "为本页编写的示例，并非 Celeste POS 源代码",
    lines: "行代码",
    tests: "个测试",
    paid: "已付款。",
    bye: "祝你今天愉快。",
    go: {
      title: "服务器用 Go 编写。",
      lead: "终端背后的一切都用它编写：接收请求的服务、检查人脸和微笑的服务，以及与银行通信的服务。",
      third: "个服务",
      notes: [
        "**简单**：整门语言只有 25 个关键字。",
        "**省事**：一条命令，生成一个可直接运行的文件。",
        "**并行**：一个任务起步只需约 2 KB 内存。",
      ],
      inner: "三项检查同时进行。",
    },
    kotlin: {
      title: "终端用 Kotlin 编写。",
      lead: "Android 应用接收金额、找到人脸、拍下微笑。做决定的始终是服务器。",
      third: "种界面语言",
      notes: [
        "**安全**：空值不会悄悄溜过去。",
        "**简洁**：只描述界面，不必一步步去画。",
        "**有来历**：名字取自芬兰湾里的一座岛。",
      ],
      inner: "漏掉一个界面，就无法编译。",
    },
    typescript: {
      title: "控制台用 TypeScript 编写。",
      lead: "给运维人员用的网页控制台：服务的健康状况、日志、每一台终端，以及一笔付款在服务器中的路径。",
      third: "个工作区",
      notes: [
        "**严格**：页面还没打开，错误就已经找到。",
        "**轻盈**：类型会消失，浏览器收到的是纯 JavaScript。",
        "**友好**：普通的 JavaScript 在这里同样受欢迎。",
      ],
      inner: "答案里没有“也许”。",
    },
    python: {
      title: "模型由 Python 准备。",
      lead: "它下载人脸模型，逐个核对文件，再转换成服务器能读的格式。顾客付款时，它的工作早已完成。",
      third: "个模型",
      notes: [
        "**清晰**：连缩进都是语法的一部分。",
        "**提前**：第一位顾客到来之前，模型已经就绪。",
        "**幽默**：名字来自 Monty Python，而不是蟒蛇。",
      ],
      inner: "不是我们的文件，到此为止。",
    },
  },
  steps: {
    label: "三步完成一次付款",
    items: [
      {
        title: "看一眼。",
        text: "终端找到你的脸。这时还不会扣款。",
      },
      {
        title: "笑一笑。",
        text: "微笑就是你的“好”。服务器会拿它和你的自然表情比较。",
      },
      {
        title: "已付款。",
        text: "收银员看到结果，你拿走咖啡。",
      },
    ],
    camera: "用你自己的微笑付款",
    drawn: "或者试试手绘的终端",
  },
  doubt: {
    title: "有疑问，就不付。",
    text: "只要有一项检查没通过、超时或者不够确定，就不会扣款。顾客换种方式付就行。",
    rows: [
      {
        case: "真实顾客，面带微笑",
        result: "已付款",
      },
      {
        case: "手机屏幕上的照片",
        result: "不是真人",
      },
      {
        case: "认识的脸，但没笑",
        result: "未扣款",
      },
      {
        case: "在笑，但钱不够",
        result: "银行拒绝",
      },
    ],
  },
  facts: {
    statement: "今天的 Celeste POS，\n是一个可运行的**原型**。",
    note: "终端和服务器是真实的，银行是模拟器。目前还没有真实的资金流动。",
    status: [
      {
        title: "已经可用",
        text: "开通、识别人脸、检查微笑，通过银行模拟器付款。",
      },
      {
        title: "正在调校",
        text: "暗光环境和强逆光。自{month}起，真实终端已在试运行。",
      },
      {
        title: "下一步",
        text: "第一家真正的银行。在那之前，Celeste POS 保持非商业性质。",
      },
    ],
  },
  video: {
    title: "最新视频",
    text: "这里总会播放 Celeste POS 频道的最新视频。",
    textClip: "Celeste POS 影片的一个片段。等频道发布视频后，最新的一条就会在这里播放。",
    follow: "点击播放，滚动页面时视频会一直跟着你。",
    open: "在 YouTube 上观看",
    play: "播放视频",
    pause: "暂停视频",
    close: "关闭小窗播放器",
    cover: "视频封面：一台 Celeste POS 终端接连完成一笔又一笔付款",
    seek: "拖动视频进度",
    full: "全屏",
    more: "更多",
    speed: "速度",
    again: "循环播放",
  },
  people: {
    title: "我想认识这些人",
    cards: [
      {
        title: "投资人",
        text: "帮 Celeste POS 从可运行的原型走到第一家真正的银行。",
        go: "聊聊投资",
      },
      {
        title: "银行、金融科技公司和终端厂商",
        text: "把微笑支付集成到你自己的产品里，用你自己的品牌。",
        go: "聊聊集成",
      },
      {
        title: "雇主",
        text: "把这个项目的首席架构师招进你的团队。",
        go: "聊聊工作机会",
      },
    ],
  },
  me: {
    title: "你好，我是德米特里。",
    text: "我是 Celeste POS 的首席架构师，也是这个构想的提出者，和一个小团队一起开发它。我是一名软件和自动化工程师，住在蒙得维的亚，正在寻找工作机会。",
    cv: "查看我的简历",
    photo: "德米特里·普里霍季科",
    turn: "德米特里转向你",
    facts: [
      {
        title: "工程经验",
        text: "在石油天然气、核电和火电行业工作五年多：自动化、工业物联网、数字孪生。",
      },
      {
        title: "编程语言",
        text: "C++ 和 Python。Celeste POS 本身则用 Go、Kotlin、TypeScript 和 Python 编写。",
      },
      {
        title: "教育背景",
        text: "热能工程硕士，优秀毕业生。C++ 开发者文凭，2025 年。",
      },
    ],
  },
  gallery: {
    title: "微笑背后",
    text: "终端、工作台，还有诞生 Celeste POS 的这座城市。没有图库照片，全是我们自己拍的。",
    open: "打开图片：{title}",
    prev: "上一张",
    next: "下一张",
    close: "关闭图片",
    counter: "{n} / {all}",
    items: [
      {
        title: "终端",
        alt: "手里拿着一台红色支付终端，屏幕提示看向摄像头",
      },
      {
        title: "工作台",
        alt: "蓝色墙边的工作台：两块屏幕、麦克风、摄像头和耳机",
      },
      {
        title: "真实的微笑",
        alt: "德米特里平静地看着镜头，然后笑了",
      },
      {
        title: "它不相信",
        alt: "同一台终端，屏幕上是红叉：它没能确认面前是真人",
      },
      {
        title: "“不”和“是”",
        alt: "两个德米特里：平直的线上方是严肃的脸，弯曲的线上方是微笑",
      },
      {
        title: "海滩",
        alt: "厚厚云层下的蒙得维的亚沙滩",
      },
      {
        title: "歇一会儿",
        alt: "日落时分，德米特里在水边",
      },
      {
        title: "能量来源",
        alt: "白盘子里的烤牛肋排",
      },
      {
        title: "立法宫",
        alt: "蓝天下的蒙得维的亚立法宫",
      },
    ],
  },
  terminal: {
    demo: "演示",
    amount: "金额",
    total: "应付金额",
    erase: "删除最后一位",
    charge: "微笑支付",
    again: "新的付款",
    retry: "再试一次",
    checks: ["距离", "光线", "表情自然", "微笑"],
    say: {
      look: "请看摄像头",
      lookHint: "把脸放进椭圆框内",
      smile: "微笑即可付款",
      smileHint: "向下拉这条线",
      smileHintCamera: "真心笑最好",
      smileHintNone: "没有摄像头，请点按钮",
      check: "正在检查…",
      checkHint: "在真实终端上，这一步由服务器完成",
      paid: "已付款",
      paidNote: "这只是演示，没有真的扣钱",
      refused: "未扣款",
      refusedText: "不笑就不付款。看一眼不等于付钱。",
      loading: "稍等，摄像头正在启动",
      noFace: "还没看到人脸",
      closer: "请再靠近一点",
      dark: "这里太暗了",
      calm: "请先保持自然表情",
    },
    receipt: {
      demo: "演示，非收据",
      sum: "金额",
      smile: "微笑",
      yes: "有",
      note: "未实际扣款",
    },
    card: {
      title: "用微笑付了款",
      call: "换你来试试",
      alt: "印着你微笑曲线的小票",
      share: "分享",
      save: "保存图片",
      write: "给我写信",
      text: "我用微笑付了款，轮到你了。",
    },
    try: {
      title: "亲自试试",
      text: "这台终端和真的一样运作，只不过是画出来的。输入金额，看一眼，笑一笑。",
      steps: [
        "随便输入一个金额，然后点“微笑支付”。",
        "终端寻找人脸：不能太远，光线要够，表情要自然。",
        "然后微笑。把屏幕上的线往下拉，或者点按钮。",
        "出结果。笑了就会出小票，不笑就不扣款。",
      ],
      smile: "微笑",
      noSmile: "不笑",
      note: "这里特意放慢了检查过程，方便你看清。",
      guide: {
        first: "先在终端上点“微笑支付”。",
        look: "嘘，终端正在看……",
        choose: "轮到你了！两个按钮选一个。",
        hurry: "大胆点，不是真钱！",
        paid: "微笑支付成功！再试试不笑会怎样。",
        refused: "不笑就不扣款。这次笑一个试试！",
      },
    },
    mode: {
      name: "终端模式",
      title: "用你自己的微笑付款",
      offer: "把这部手机或这台电脑变成一台 Celeste POS 终端：用你的摄像头和你的微笑，无需注册。",
      open: "打开终端",
      text: "输入金额，点按钮，然后对着摄像头微笑。",
      privacy:
        "这只是模拟：不会识别任何人，也不会扣任何钱。摄像头画面只在这台设备上处理，不会保存，也不会上传。",
      short: "只是模拟，画面不会离开这台设备。",
      smile: "不用摄像头，直接微笑",
      close: "退出终端模式",
      code: "这台终端的二维码",
      scan: "用手机摄像头扫一扫，手机也会变成一台终端。",
      pass: "用另一部手机的摄像头扫一扫，它就会变成一台终端。",
      back: "返回终端",
      install: "添加到主屏幕",
    },
  },
  journal: {
    title: "开发日志",
    text: "整个故事都在一张小票上：从最初的交谈，到用 Go 编写的服务器。从十一月起，所有日期都取自提交历史。",
    link: "项目开发日志",
    start: "十月初",
    sum: "合计",
    due: "应付",
    smile: "一个微笑",
    bars: "一条线，就是一天的工作。",
    more: "未完待续",
    entries: [
      {
        title: "先从交谈开始",
        text: "我们和南美洲的几位客户、投资人讨论了这个项目。那时还没有代码，只有一个想法：用脸付款。",
      },
      {
        title: "第一批代码",
        text: "用 Kotlin 写的终端应用：找到人脸，确认面前是真人，再发出付款。",
      },
      {
        title: "用 Rust 写的服务器",
        text: "研究开始了，核心逻辑也随之成形：认出人脸、征得同意、完成付款。",
      },
      {
        title: "第一笔扣款",
        text: "终端认出了顾客，并显示了付款结果。当时用的是测试资金，现在也是。",
      },
      {
        title: "在终端上征得同意",
        text: "顾客在收银台开通刷脸付款，开通前先表示同意。",
      },
      {
        title: "带账户的银行模拟器",
        text: "测试顾客有了余额，所以现在付款也可能因为余额不足被拒。",
      },
      {
        title: "用微笑代替按钮",
        text: "从此，付款由微笑来确认。测试环境也在同一天建好：一条命令就能启动整个服务器。",
      },
      {
        title: "网页控制台",
        text: "服务状态、日志、终端和每笔付款的路径，都能在浏览器里看到。控制台用 TypeScript 编写。",
      },
      {
        title: "从头检查一遍",
        text: "我们重新读了全部代码，寻找错误和安全上的薄弱处。",
      },
      {
        title: "小服务器就够用",
        text: "全部服务跑在 {cores} 核 CPU 和 {memory} GB 内存上，不用显卡。",
      },
      {
        title: "取名 Celeste",
        text: "项目有了名字和标志：人脸识别框里的一只水豚。",
      },
      {
        title: "由服务器判断微笑",
        text: "服务器读取一小段连续画面，再和自然表情比较。不笑就不扣款。",
      },
      {
        title: "开始试运行",
        text: "Celeste POS 开始在真实终端上运行，连着测试服务器和银行模拟器。",
      },
      {
        title: "让终端更轻松",
        text: "在一台性能普通的终端上测试后，我们找到了卡顿的地方。现在应用会把更多性能留给屏幕。",
      },
      {
        title: "公开的部分",
        text: "可以公开的内容都搬到了 GitHub：这个网站、影片和制作影片的代码，还有品牌设计。产品本身的代码仍不公开。",
      },
      {
        title: "用 Go 写的服务器",
        text: "整个服务器从 Rust 改用 Go 重写：更容易扩展，更容易接入其他系统，也更容易继续开发。",
      },
      {
        title: "一切照常工作",
        text: "我们在新服务器上把全程重走了一遍：录入人脸、微笑付款、撤销付款、删除人脸。手机屏幕上的照片被拒绝了。",
      },
    ],
  },
  motion: {
    less: "减少动效",
    more: "恢复动效",
  },
  leave: {
    opening: "正在打开 {name}",
  },
  footer: {
    title: "由一个小团队在蒙得维的亚打造。",
    text: "德米特里·普里霍季科是项目的首席架构师，也是这个构想的提出者。在西班牙语里，celeste 的意思是天蓝色。",
    contacts: "联系方式",
    email: "邮箱",
    telegram: "Telegram",
    youtube: "YouTube",
    github: "GitHub",
    linkedin: "LinkedIn",
    fine: "非商业项目，{month}",
    place: "乌拉圭蒙得维的亚，UTC−3",
    privacy: "你的数据",
  },
  closing: {
    next: "下一页",
    pages: {
      home: "首页",
      how: "工作原理",
      security: "安全",
      inside: "技术",
      contact: "联系我",
    },
  },
  how: {
    title: "一笔付款，\n从头到尾。",
    routeLabel: "一笔付款的路径",
    stops: [
      {
        title: "收银台",
        text: "收银员输入金额，请你看向摄像头。",
      },
      {
        title: "终端",
        text: "找到你的脸，拍下微笑，把两样都加密后发出去。",
      },
      {
        title: "服务器",
        text: "检查一切。只有服务器能说“好”。",
      },
      {
        title: "银行",
        text: "完成转账。目前这里还是模拟器。",
      },
    ],
    asksTitle: "服务器会问三个问题",
    asks: [
      {
        q: "是真人吗？",
        a: "这项检查用来拦住屏幕上的照片或视频。",
      },
      {
        q: "是谁？",
        a: "把这张脸和开通了 Celeste POS 的人进行比对。",
      },
      {
        q: "笑了吗？",
        a: "在多帧画面中读取微笑，再和自然表情比较。",
      },
    ],
    asksEnd: "三个“是”，付款请求就会发往银行。",
    onoffTitle: "想开就开，想关就关。",
    onoffText: "你只需在同意后开通一次 Celeste POS。关掉它，描述你面部的那些数字就会被删除。",
    toggle: "为这位顾客开通 Celeste POS",
  },
  security: {
    title: "试试骗过它。",
    tryLabel: "谁站在终端前",
    tries: ["真实顾客", "屏幕上的照片", "不笑", "钱不够"],
    gates: ["真人", "已开通的顾客", "微笑", "余额充足"],
    hints: [
      "不是屏幕上的照片或视频",
      "开通过 Celeste POS 的脸",
      "在多帧画面中读取",
      "银行批准这笔金额",
    ],
    verdicts: [
      "已付款。",
      "已拦截。屏幕不是人。",
      "未扣款。看一眼不等于付钱。",
      "已拒绝。银行说不行。",
    ],
    faceTitle: "你的脸会经历什么",
    face: [
      {
        lead: "一张图像。",
        text: "服务器在图中找到人脸。",
      },
      {
        lead: "{n} 个数字。",
        text: "认出你只需要这些。",
      },
      {
        lead: "没有名字。",
        text: "这些数字存在一个编号下，和你的个人信息分开保存。",
      },
    ],
    faceLabel: "一张脸变成编号下的一组数字",
  },
  inside: {
    title: "四种语言，\n一个微笑。",
    ringLabel: "各语言的代码行数",
    total: "行代码",
    note: "粗略估算，统计于 {date}，包含测试。不含生成的代码、第三方库、SQL 和 shell 脚本。",
    jobs: {
      go: "服务器及其工具和测试",
      kotlin: "终端上的 Android 应用",
      typescript: "运维用的网页控制台",
      python: "模型及相关工具",
    },
    partsTitle: "由什么组成",
    parts: [
      {
        name: "终端应用",
        what: "接收金额、找到人脸、拍下微笑",
        tech: "Kotlin，Android {android} 及以上",
      },
      {
        name: "网关",
        what: "唯一的入口。每个请求都经过加密，而且只能用一次",
        tech: "Go，双向 TLS",
      },
      {
        name: "四个服务",
        what: "人脸、顾客、付款和审计日志",
        tech: "Go、NATS、Protocol Buffers",
      },
      {
        name: "存储",
        what: "个人信息和人脸数字分开保存",
        tech: "PostgreSQL、Qdrant",
      },
    ],
    needTitle: "运行它需要什么",
    need: "一台 **{cores} 核、{memory} GB** 的小服务器。运行 **Android {android}** 或更高版本的终端。以及与你的银行的连接。",
    needNote: "目前还没有认证，也没有准确率数据。等有了，会放在这个页面上。",
  },
  form: {
    title: "跟我聊聊。",
    intro: "说说你需要什么。最好用英语或俄语，西班牙语我还在学。",
    topic: "主题（选填）",
    topics: {
      invest: "投资",
      integrate: "集成",
      work: "招聘",
      other: "其他",
    },
    given: "名",
    family: "姓",
    middle: "中间名（选填）",
    org: "公司或机构（选填）",
    email: "邮箱",
    phone: "电话（选填）",
    phoneHint: "最好带上 + 和国家代码",
    message: "你想聊些什么？",
    consent: "可以用这些信息回复我。",
    privacy: "我如何处理你的信息",
    send: "发送",
    sending: "正在发送…",
    steps: {
      name: "怎么称呼你？",
      reply: "我该回复到哪里？",
      add: "再加一项：",
      middle: "中间名",
      org: "公司",
      phone: "电话",
      next: "下一步",
      back: "上一步",
      at: "第 {n} 步，共 {all} 步",
    },
    errors: {
      given: "请填写你的名。任何文字都可以，也可以带连字符、撇号或空格。",
      family: "请填写你的姓。任何文字都可以，也可以带连字符、撇号或空格。",
      middle: "这里只能填文字，需要时可以带连字符、撇号或空格。",
      email: "请填写一个我能回复的邮箱地址，例如 name@example.com。",
      phone: "请检查号码：应为 8 到 15 位数字。",
      message: "再多说一点吧，一两句话就够了。",
      consent: "勾选这一项，我才能回复你。",
      summary: "有几项需要再看一下，请查看下方的提示。",
    },
    mate: {
      hello: "你好！请填一下表单吧，这对我很重要。",
      met: "很高兴认识你！",
      org: "哇，听起来很厉害！",
      email: "好的，我会写信到这里。",
      phone: "我会保密，绝不骚扰。",
      message: "这个有意思！",
      consent: "谢谢你的信任！",
      quick: "哇，好快！",
      invest: "真是好消息！",
      integrate: "我们一起做出来！",
      work: "我洗耳恭听！",
      other: "我开始好奇了！",
      typo: "嗯，这里写对了吗？",
      waiting: "不着急，我在这儿等你。",
      ready: "都填好了！点“发送”就行。",
      missed: "就差一点！看看标出的几项。",
      stay: "等等！请别走！",
      phew: "呼，谢谢你留下来！",
      bye: "回头见！",
      tickle: "哈哈，好痒！",
      back: "欢迎回来！你写的内容还在。",
      peek: "我没偷看哦！",
      long: "写得真详细！我喜欢。",
      erase: "没关系，重新写就好。",
      hum: "等你的时候，我吹吹口哨。",
      woke: "嗯？我可没睡着！",
      laugh: "哈哈哈，别闹了！",
      dizzy: "哎呀，头好晕……",
      sent: "太好了！已经发出去啦。",
    },
    stub: {
      title: "表单还没有接通。",
      text: "什么都没有发出去，不过你可以用自己的邮件应用发送。",
      ready: "邮件打开时会带上已经写好的内容。",
      mail: "在我的邮件应用中打开",
      copy: "复制我的内容",
      copied: "已复制",
      back: "返回表单",
    },
    failed: {
      title: "消息没有发出去。",
      text: "你写的内容还在。再试一次，或者用邮件应用发送。",
      retry: "再试一次",
      mail: "在我的邮件应用中打开",
    },
    sent: {
      title: "已发送，谢谢！",
      text: "德米特里会回复到 {email}。",
    },
    mailSubject: "Celeste POS：{topic}",
    mailLong: "你的消息太长，放不进邮件链接，所以按钮会把它复制下来。请粘贴到打开的邮件里。",
    mailPaste: "（请在这里粘贴你的消息，内容已经复制好了。）",
    noscript: "这个表单需要 JavaScript。也可以直接给我写信：",
    open: "打开表单",
    close: "关闭表单",
    side: {
      email: "邮箱",
      linkedin: "LinkedIn",
      youtube: "YouTube",
      github: "GitHub",
      channel: "Telegram 频道",
      scan: "扫码打开频道",
      chat: "聊天即将开放",
      chatOpen: "更喜欢聊天？",
      telegram: "Telegram",
    },
  },
  privacy: {
    title: "你的数据",
    lead: "本站收集什么、你的浏览器保存什么、哪些内容永远不会离开你的设备，这里用大白话说清楚。",
    updated: "更新于 {date}",
    form: {
      title: "表单",
      text: [
        "你给我写信时，表单会请你填写姓名、邮箱和留言，也可以选填中间名、公司和电话。这些信息我只用来做一件事：给你回信。",
        "你输入的内容会作为草稿留在当前浏览器标签页里，刷新页面也不会丢失。关闭标签页，草稿就会清除。",
      ],
      stub: "目前表单本身不会发送任何内容。它会帮你打开自己的邮件应用并填好正文，由你亲自把邮件发到 {email}。",
      live: "你的留言会通过表单服务 Formspree 发到我的邮箱，Formspree 会保存一份副本，直到我把它删除。只有我本人阅读，也只用来回复你。不会拿去群发邮件，也没有广告。",
    },
    camera: {
      title: "摄像头",
      text: [
        "只有在终端模式下，并且经过你的允许，摄像头才会打开。画面直接在你的浏览器里分析，用来找到人脸和微笑。画面不会离开你的设备，不会被保存，也不会发送到任何地方，更不会识别任何人。",
        "找人脸的模型从本站加载，不经过第三方。关闭终端模式，摄像头随即关闭。",
        "用微笑付款后，浏览器会画出一张小票。上面只有你微笑的曲线，没有你的脸；除非你自己分享，这张图片会一直留在你手里。",
      ],
    },
    video: {
      title: "视频",
      text: [
        "首页的视频由 YouTube 播放，地址是 youtube-nocookie.com。只有在你点击播放后才会加载，在此之前页面不会连接 YouTube。开始播放后，适用 YouTube 自己的规则。",
      ],
    },
    browser: {
      title: "你的浏览器保存什么",
      text: [
        "你选择的主题和“减少动效”设置会保存在浏览器里，直到你清除浏览器数据。",
        "还有几条记录只保存在当前标签页，关闭后就会消失：表单草稿，以及你浏览到的位置，比如画廊里打开的那张照片。",
        "终端页面会在浏览器里保存一份自己的副本，连同找人脸的模型一起，这样没有网络也能打开。副本里没有任何关于你的信息，清除本站数据后就会消失。",
        "没有 Cookie，没有统计分析，没有广告。字体也由本站提供。",
      ],
    },
    stats:
      "没有 Cookie，也没有广告。Cloudflare Web Analytics 只统计页面被打开的次数、屏幕类型和加载速度，不使用 Cookie，也不会跨网站跟踪任何人。字体同样来自本站。",
    others: {
      title: "其他网站",
      text: [
        "指向 Telegram、YouTube、GitHub 和 LinkedIn 的链接会打开这些网站，那里适用它们各自的隐私规则。",
      ],
    },
    ask: {
      title: "问我",
      text: "想知道我保存了你的哪些信息，或者希望删除，请写信到 {email}。",
    },
  },
  notFound: {
    title: "这里什么都没有。",
    text: "这个地址没有页面。一条平直的线，就表示“不”。",
    home: "返回首页",
  },
} satisfies Dictionary;

export default dict;
