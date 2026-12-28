import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, basename, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const OUTLINE_PATH = join(root, 'pages/math/学习大纲.md');
const TOOL_HTML_PATH = join(root, '数学学习笔记.html');
const MATH_DIR = join(root, 'pages/math');

const DATA_RE = /<script type="application\/json" id="math-outline-data">\s*([\s\S]*?)<\/script>/;
const MANIFEST_RE = /<script type="application\/json" id="notes-manifest">\s*([\s\S]*?)<\/script>/;

export const CONTENT_TAG_IDS = [
  'math-ctag-basic',
  'math-ctag-algebra',
  'math-ctag-analysis',
  'math-ctag-geo',
  'math-ctag-discrete',
  'math-ctag-prob',
  'math-ctag-applied',
];

export const STAGE_TAG_IDS = [
  'math-stag-elem',
  'math-stag-mid',
  'math-stag-ug',
  'math-stag-grad',
];

export const CONTENT_KEYWORDS = {
  'math-ctag-basic': [
    '数位', '四则', '加法', '减法', '乘法', '除法', '分数', '运算定律', '去括号', '基数', '序数',
    '一一对应', '整除', '因数', '倍数', '质数', '素数', '合数', '分解质因数', '奇数', '偶数',
    '最大公约数', '最小公倍数', '命题', '逻辑', '谓词', '联结词', '真值', '集合', '空集', '交集',
    '并集', '幂集', '笛卡尔积', '悖论', '公理', '命题演算', '谓词演算', '量词', '范式',
  ],
  'math-ctag-algebra': [
    '代数', '方程', '多项式', '因式分解', '二次方程', '不等式', '数列', '等差数列', '图文算式',
    '向量', '矩阵', '线性方程组', '行列式', '特征值', '特征向量', '线性变换', '群', '环', '理想',
    '域', '模', 'Galois', '伽罗瓦', '范畴', '函子', '自然变换', '伴随函子', 'Yoneda',
  ],
  'math-ctag-analysis': [
    '微积分', '导数', '微分', '积分', '极限', '连续', '一致连续', '级数', '收敛', '实数完备',
    '测度', '勒贝格', 'Lebesgue', '黎曼', 'Riemann', '复分析', '解析函数', 'Cauchy', '柯西', '留数',
    '解析延拓', '泛函', 'Banach', '巴拿赫', 'Hilbert', '希尔伯特', '线性算子', '谱定理', '紧算子',
    '微分方程', '常微分', '偏微分', 'Green', '格林函数', '变分法', '动力系统',
  ],
  'math-ctag-geo': [
    '几何', '点线面', '三角形', '四边形', '圆', '周长', '面积', '体积', '立体图形', '平面图形',
    '正方体', '展开图', '图形观察', '位置与运动', '图形计数', '拓扑', '拓扑空间', '紧致', '连通',
    '基本群', '流形', '切空间', '度量', '曲率', '测地线', '欧几里得',
  ],
  'math-ctag-discrete': [
    '排列', '组合', '加法原理', '乘法原理', '一笔画', '路径', '二项式', '容斥', '递推', '生成函数',
    '图论', '树', '生成树', '欧拉', '哈密顿', '平面图', '图着色', '线性规划', '整数规划', '网络流',
    '组合优化', '近似算法', '大炮发射法',
  ],
  'math-ctag-prob': [
    '概率', '统计', '随机变量', '期望', '方差', '大数定律', '中心极限', '估计', '假设检验', '回归',
    '方差分析', '贝叶斯', '样本', '分布',
  ],
  'math-ctag-applied': [
    '单位换算', '人民币', '年月日', '钟面', '序数', '间隔', '周期', '数量关系', '归一', '归总', '连乘',
    '连除', '称重', '行程', '价格', '工作效率', '还原', '和差', '移多补少', '火柴棒', '空瓶',
    '巧填算符', '筛子', '扫雷', '数独', '应用', '数值', '有限元', '误差', '优化', '计算数学',
  ],
};

export const STAGE_KEYWORDS = {
  'math-stag-elem': [
    '启蒙', '认识', '数位', '图文算式', '平面图形', '立体图形', '正方体', '图形观察', '周长',
    '单位换算', '人民币', '钟面', '间隔', '周期', '归一', '归总', '火柴棒', '空瓶', '巧填算符',
    '筛子', '扫雷', '数独', '大炮发射法', '一笔画', '分类',
  ],
  'math-stag-mid': [
    '一元一次方程', '多项式', '因式分解', '二次方程', '不等式', '三角形', '圆', '几何证明',
    '点线面', '面积与体积',
  ],
  'math-stag-ug': [
    '数理逻辑', '命题演算', '谓词演算', '谓词逻辑', '命题逻辑', '集合论', '集合', '幂集',
    '笛卡尔积', '交集', '并集', '空集', '真值表', '量词', '范式', '公理', '线性代数', '微积分',
    '概率空间', '随机变量', '大数定律', '中心极限', '图论',
  ],
  'math-stag-grad': [
    '群论', '环与理想', '域论', '模论', 'Galois', '测度', 'Lebesgue', '范畴', '函子', '拓扑空间',
    '紧致', '连通', '基本群', '流形', '切空间', 'Riemann度量', '曲率', '测地线', 'Banach', 'Hilbert',
    '泛函分析', '谱定理', '紧算子', '微分方程', '常微分', '偏微分', '变分法', '动力系统',
    '抽象代数', '实分析', '复分析', '拓扑学', '数论', '统计学', '离散优化', '计算数学',
  ],
};

function countOccurrences(text, needle) {
  let count = 0;
  let pos = 0;
  while (true) {
    const idx = text.indexOf(needle, pos);
    if (idx === -1) break;
    count += 1;
    pos = idx + needle.length;
  }
  return count;
}

function bestTag(corpus, keywords, ids, label) {
  let bestId = null;
  let bestScore = 0;
  for (const id of ids) {
    let score = 0;
    for (const word of keywords[id] || []) {
      if (!word) continue;
      score += countOccurrences(corpus, word);
    }
    if (score > bestScore) {
      bestScore = score;
      bestId = id;
    }
  }
  if (!bestId) {
    throw new Error(`无法识别${label}标签，请补充关键词`);
  }
  return bestId;
}

export function recognizeNoteTags(corpus) {
  return {
    content: bestTag(corpus, CONTENT_KEYWORDS, CONTENT_TAG_IDS, '内容'),
    stage: bestTag(corpus, STAGE_KEYWORDS, STAGE_TAG_IDS, '学段'),
  };
}

function parseManifest(html) {
  const m = html.match(MANIFEST_RE);
  if (!m) throw new Error('未找到 notes-manifest');
  return JSON.parse(m[1]);
}

function longestCommonSubstringLength(a, b) {
  let best = 0;
  const dp = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    let prev = 0;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev + 1;
        if (dp[j] > best) best = dp[j];
      } else {
        dp[j] = 0;
      }
      prev = tmp;
    }
  }
  return best;
}

function nameScore(stageName, names) {
  let best = 0;
  for (const name of names) {
    if (!name) continue;
    if (stageName === name) return 100;
    if (name.includes(stageName) || stageName.includes(name)) {
      best = Math.max(best, 60);
    } else {
      const l = longestCommonSubstringLength(stageName, name);
      if (l >= 2) best = Math.max(best, l * 10);
    }
  }
  return best;
}

function stripFrontmatter(md) {
  return md.replace(/^---\n[\s\S]*?\n---\n?\n?/, '');
}

export function computeOutlineData(rawData, manifest, mathDir) {
  const manifestByFile = new Map();
  for (const g of manifest) {
    for (const item of g.items) {
      if (item.file) manifestByFile.set(item.file, { group: g.group, title: item.title });
    }
  }

  const data = JSON.parse(JSON.stringify(rawData));
  const stageById = new Map(data.stages.map((s) => [s.id, s]));
  const notesByStage = new Map(data.stages.map((s) => [s.id, []]));

  for (const group of data.groups) {
    const dir = join(mathDir, group.name);
    if (!existsSync(dir) || !statSync(dir).isDirectory()) continue;
    const files = readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
    for (const file of files) {
      const relFile = `${group.name}/${file}`;
      const m = manifestByFile.get(relFile);
      if (!m) throw new Error(`笔记不在清单中: ${relFile}`);
      const raw = readFileSync(join(dir, file), 'utf8');
      const base = basename(file).replace(/\.md$/, '').replace(/^\d+\./, '');
      const corpus = `${m.title}\n${base}\n${stripFrontmatter(raw)}`;
      let recognized;
      try {
        recognized = recognizeNoteTags(corpus);
      } catch (err) {
        throw new Error(`${relFile}: ${err.message}`);
      }

      const candidates = group.stageIds.map((sid) => stageById.get(sid)).filter(Boolean);
      let maxScore = -1;
      const scores = candidates.map((stage) => {
        let score = nameScore(stage.name, [m.title, base]);
        if (stage.tags.content.includes(recognized.content)) score += 40;
        if (stage.tags.stage.includes(recognized.stage)) score += 40;
        if (score > maxScore) maxScore = score;
        return { stage, score };
      });
      if (maxScore <= 0) {
        throw new Error(`无法关联笔记到阶段: ${relFile}`);
      }
      const note = {
        title: m.title,
        file: relFile,
        href: '#/' + `${m.group}/${m.title}`.split('/').map(encodeURIComponent).join('/'),
        tags: { content: recognized.content, stage: recognized.stage },
      };
      for (const { stage, score } of scores) {
        if (score === maxScore) notesByStage.get(stage.id).push(note);
      }
    }
  }

  const normalizedStages = [];
  for (const group of data.groups) {
    for (const sid of group.stageIds) {
      const stage = stageById.get(sid);
      if (!stage) continue;
      const notes = notesByStage.get(sid) || [];
      notes.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
      normalizedStages.push({ ...stage, notes });
    }
  }

  return {
    contentTags: data.contentTags,
    stageTags: data.stageTags,
    groups: data.groups,
    stages: normalizedStages,
  };
}

function replaceDataBlock(md, jsonStr) {
  const re = /(<script type="application\/json" id="math-outline-data">)[\s\S]*?(<\/script>)/;
  if (!re.test(md)) throw new Error('未找到 math-outline-data 数据块');
  return md.replace(re, (_, open, close) => `${open}\n${jsonStr}\n${close}`);
}

function main() {
  const isCheck = process.argv.includes('--check');
  const md = readFileSync(OUTLINE_PATH, 'utf8');
  const m = md.match(DATA_RE);
  if (!m) throw new Error('学习大纲.md 中未找到 math-outline-data 数据块');
  const rawData = JSON.parse(m[1]);
  const manifest = parseManifest(readFileSync(TOOL_HTML_PATH, 'utf8'));
  const expected = computeOutlineData(rawData, manifest, MATH_DIR);
  const expectedStr = JSON.stringify(expected, null, 2);
  const currentStr = JSON.stringify(rawData, null, 2);

  if (currentStr === expectedStr) {
    if (isCheck) console.log('outline data up to date');
    return;
  }
  if (isCheck) {
    console.error('大纲数据已过期，请运行 node scripts/build-math-outline.mjs');
    process.exit(1);
  }
  writeFileSync(OUTLINE_PATH, replaceDataBlock(md, expectedStr));
  console.log('已更新 pages/math/学习大纲.md');
}

const isMain = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (isMain) main();
