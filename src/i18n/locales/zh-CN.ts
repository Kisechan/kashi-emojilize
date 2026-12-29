export const zhCN = {
  meta: {
    title: '歌词 Emoji 化小工具 - Vocaloid Kashi Emojilize',
    description: '歌词和文案 emoji 增强工具，为你的创意内容自动添加生动的 emoji 表情',
  },
  app: {
    title: '歌词 Emoji 化小工具',
    subtitle: 'Vocaloid Kashi Emojilize',
    logoAlt: '歌词 Emoji 化小工具',
    languageLabel: '切换语言',
    footerBuiltWith: 'Built with Vue 3 / Vite / Reka UI',
  },
  gate: {
    loading: '正在载入安全验证…',
    prompt: '请完成下方验证，通过后将自动进入。',
    verifying: '正在确认验证结果…',
    unavailable: '安全验证暂不可用。',
    widgetLoadFailed:
      '验证组件加载失败。如正在使用代理，请切换节点或将 challenges.cloudflare.com 设为直连后重试。',
    failed: '验证未通过，请重试。',
    expired: '验证已过期，请重试。',
    sessionExpired: '会话已到期，请重新验证。',
    sessionInvalid: '会话已失效，请重新验证。',
    retry: '重新验证',
  },
  editor: {
    currentStyle: '生成风格',
    styleExamples: '示例',
    filteredLinesHint: '{kept} / {total} 行生效',
    setIgnoreRuleTitle: '设置忽略行规则',
    helpTitle: '查看功能说明',
    helpButton: '使用说明',
    placeholder: '输入歌词或文案...',
    shortcutSubmit: '快速提交',
    maxChars: '最多 5000 字',
    unknownStyle: '未知风格',
  },
  actions: {
    submit: '提交',
    processing: '处理中',
    clear: '清空',
    copy: '复制',
    copiedShort: '已复制',
    close: '关闭',
    submitSuccess: '生成完成',
    copied: '已复制到剪贴板',
    copyFailed: '复制失败，请重试',
  },
  output: {
    title: '输出结果',
    empty: '输出结果将显示于此',
  },
  styles: {
    drawerTitle: '选择生成风格',
    restrained: {
      name: '收敛版',
      example:
        '☺️我🍰喜欢蛋糕，也喜欢你🥰\n🥄用银匙去敲敲茶托的话就会与古代鱼🐟🌊一起到海底的遗迹旅行！🏛\n你讨厌我了吗？当我那样问道😖❓\n你轻抚我的头🫳😗\n某个家族的御茶会议😌🍵',
    },
    enhanced: {
      name: '加强版',
      example:
        '那是什么眼神👁️果然是那种眼神😨\n已经不是第一次见到了呢💧\n那是什么眼神快👁️别这样了😱😭\n明明只是可爱❤️却像变成了罪人😔\n脱轨❌脱轨❌崩毁💥\n因一个秘密就崩毁💔\n要坏掉了😭对不起😔💔',
    },
    symmetric: {
      name: '对称版',
      example:
        '👻任谁的灵魂都充满👻\n💔紫给紫给紫给💔\n🥵痛苦和会愤怒的人😡\n😋都被吃干抹净了😋\n🤔可为何此时此刻仍会🥹\n😭如此不断刺痛着😭',
    },
  },
  ignore: {
    drawerTitle: '选择忽略行规则',
    modes: {
      none: {
        name: '保留所有行',
        description: '不进行任何处理',
      },
      odd: {
        name: '忽略奇数行',
        description: '过滤第 1, 3, 5... 行',
      },
      even: {
        name: '忽略偶数行',
        description: '过滤第 2, 4, 6... 行',
      },
    },
    exampleLines: [
      '僕らは命に嫌われている',
      '我们被生命厌恶着',
      '軽々しく死にたいだとか',
      '轻飘飘地说出「想死」这种话',
      '軽々しく命を見てる僕らは',
      '如此轻贱生命的我们',
      '命に嫌われている',
      '被生命厌恶着',
    ],
  },
  welcome: {
    ariaLabel: '欢迎使用歌词 Emoji 化小工具',
    greeting: '欢迎使用歌词 Emoji 化小工具',
    featuresTitle: '项目功能',
    features: [
      '为歌词等文本自动添加 Emoji',
      '支持多种生成风格：收敛版、加强版、对称版',
      '支持按奇偶行过滤双语歌词，快速处理并实时预览',
      '由 DeepSeek LLM 驱动',
    ],
    guideTitle: '使用指南',
    guideSteps: [
      '在左侧输入框粘贴或输入歌词文本（最多 5000 字）',
      '点击「生成风格」或「忽略行规则」徽章进行调整',
      '点击「提交」或使用快捷键提交',
      '等待处理完成，在右侧查看增强后的文本',
      '点击「复制」按钮复制到剪贴板',
    ],
    aboutTitle: '关于项目',
    aboutPrefix: '本项目由 ',
    aboutMiddle: ' 创建和维护。如果你觉得这个工具对你有帮助，欢迎',
    aboutLinkText: '在 GitHub 仓库给个 Star 支持一下',
    aboutSuffix: '～',
    confirm: '我知道了！',
  },
  errors: {
    METHOD_NOT_ALLOWED: '请求方法不允许',
    NOT_FOUND: '请求的接口不存在',
    INVALID_JSON: '请求格式无效',
    PAYLOAD_TOO_LARGE: '请求内容过大，请精简文本后重试',
    RATE_LIMITED: '请求过于频繁，请稍后再试',
    INTERNAL_ERROR: '服务器内部错误，请稍后重试',
    SESSION_REQUIRED: '会话已失效，请重新完成人机验证',
    ORIGIN_NOT_ALLOWED: '当前站点无法发起验证',
    VERIFICATION_UNAVAILABLE: '验证服务尚未配置，暂不可用',
    MISSING_TURNSTILE_TOKEN: '缺少有效的人机验证凭证',
    TURNSTILE_FAILED: '人机验证未通过，请重试',
    INVALID_REQUEST: '请求参数格式错误',
    MISSING_TEXT: '请输入需要处理的文本',
    INVALID_TEXT_TYPE: '文本格式不正确',
    EMPTY_TEXT: '过滤后的文本不能为空',
    TEXT_TOO_LONG: '文本长度超过 5000 字限制',
    INVALID_STYLE: '所选生成风格无效',
    MISSING_API_KEY: '服务端 API Key 未配置',
    DEEPSEEK_AUTH_FAILED: '模型服务认证失败，请联系管理员',
    DEEPSEEK_RATE_LIMITED: '模型服务繁忙，请稍后重试',
    DEEPSEEK_API_ERROR: '模型服务返回异常，请稍后重试',
    DEEPSEEK_INVALID_RESPONSE: '模型返回内容无效，请重试',
    DEEPSEEK_EMPTY_RESPONSE: '模型未返回任何内容，请重试',
    DEEPSEEK_REQUEST_FAILED: '模型服务连接失败，请稍后重试',
    DEEPSEEK_TIMEOUT: '模型处理超时，请稍后重试',
    NETWORK_ERROR: '网络连接失败，请检查网络或 API 地址配置',
    REQUEST_TIMEOUT: '请求超时，请稍后重试',
    INVALID_RESPONSE_FORMAT: '服务响应格式错误',
    EMPTY_RESPONSE: '返回数据为空',
    ENHANCE_FAILED: '增强失败，请稍后重试',
    API_ERROR: '请求失败，请稍后重试',
    UNKNOWN_ERROR: '发生未知错误，请稍后重试',
  },
} as const;

export type MessageSchema = {
  meta: { title: string; description: string };
  app: {
    title: string;
    subtitle: string;
    logoAlt: string;
    languageLabel: string;
    footerBuiltWith: string;
  };
  gate: {
    loading: string;
    prompt: string;
    verifying: string;
    unavailable: string;
    widgetLoadFailed: string;
    failed: string;
    expired: string;
    sessionExpired: string;
    sessionInvalid: string;
    retry: string;
  };
  editor: {
    currentStyle: string;
    styleExamples: string;
    filteredLinesHint: string;
    setIgnoreRuleTitle: string;
    helpTitle: string;
    helpButton: string;
    placeholder: string;
    shortcutSubmit: string;
    maxChars: string;
    unknownStyle: string;
  };
  actions: {
    submit: string;
    processing: string;
    clear: string;
    copy: string;
    copiedShort: string;
    close: string;
    submitSuccess: string;
    copied: string;
    copyFailed: string;
  };
  output: { title: string; empty: string };
  styles: {
    drawerTitle: string;
    restrained: { name: string; example: string };
    enhanced: { name: string; example: string };
    symmetric: { name: string; example: string };
  };
  ignore: {
    drawerTitle: string;
    modes: {
      none: { name: string; description: string };
      odd: { name: string; description: string };
      even: { name: string; description: string };
    };
    exampleLines: readonly string[];
  };
  welcome: {
    ariaLabel: string;
    greeting: string;
    featuresTitle: string;
    features: readonly string[];
    guideTitle: string;
    guideSteps: readonly string[];
    aboutTitle: string;
    aboutPrefix: string;
    aboutMiddle: string;
    aboutLinkText: string;
    aboutSuffix: string;
    confirm: string;
  };
  errors: Record<keyof typeof zhCN.errors, string>;
};
