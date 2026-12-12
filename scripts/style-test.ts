// 用于测试不同风格的文本增强效果（使用 Node 22 原生 fetch 与 parseArgs，无额外依赖）
// 使用方法：
//   KASHI_TEST_SESSION=<session_token> node --experimental-strip-types scripts/style-test.ts --api=local --style=enhanced

import { parseArgs } from 'node:util';
import { VALID_STYLES, type StyleType } from '../shared/types.ts';

const { values } = parseArgs({
  options: {
    api: { type: 'string', short: 'a', default: 'local' },
    style: { type: 'string', short: 's' },
  },
});

const API_URL =
  values.api === 'remote' ? 'https://kashi.kscn.uk' : 'http://localhost:5173';

if (values.style && !(VALID_STYLES as readonly string[]).includes(values.style)) {
  console.error(`无效的风格: ${values.style}，可选值: ${VALID_STYLES.join(', ')}`);
  process.exit(1);
}

async function enhanceText(
  text: string,
  style: StyleType
): Promise<{ text: string; duration: number }> {
  const startTime = Date.now();

  const response = await fetch(`${API_URL}/api/enhance`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.KASHI_TEST_SESSION}`,
    },
    body: JSON.stringify({ text, style, stream: false }),
  });

  const duration = Date.now() - startTime;

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const data = (await response.json()) as {
    success: boolean;
    data?: string;
    error?: string;
  };

  if (!data.success || !data.data) {
    throw new Error(data.error || '增强失败');
  }

  return { text: data.data, duration };
}

async function runStyleTest() {
  if (!process.env.KASHI_TEST_SESSION) {
    throw new Error('请先配置环境变量 KASHI_TEST_SESSION');
  }

  const inputTexts = [
    '晴れた雲を見ていた\n昨日夜空に重ねた青を\n浅く影に隠れた\n君の描いた空が消えない\n忘れたら 君はいなくなるから\n揺らいだ昨日を思い出せ',
    '知らない知らない僕は何も知らない\n叱られた後のやさしさも\n雨上がりの手の温もりも\nでも本当は本当は本当は本当に寒いんだ',
  ];

  const stylesToTest: readonly StyleType[] = values.style
    ? [values.style as StyleType]
    : VALID_STYLES;

  for (const inputText of inputTexts) {
    console.log('开始测试以下文案：\n');
    console.log(inputText);
    console.log('\n====================\n');

    for (const style of stylesToTest) {
      try {
        console.log(`风格: ${style}`);
        const result = await enhanceText(inputText, style);
        console.log(`结果:\n${result.text}`);
        console.log(`耗时: ${result.duration}ms`);
        console.log('--------------------\n');
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`风格 ${style} 测试失败:`, message);
      }
    }
  }
}

runStyleTest().catch((error: unknown) => {
  console.error('测试过程中发生错误:', error instanceof Error ? error.message : String(error));
  process.exit(1);
});
