#!/usr/bin/env node
/**
 * scripts/auto-generate-prompts.mjs
 *
 * PromptHub「重複ゼロ・ロングテール検索キーワード特化型」SEO記事自動生成エンジン
 *
 * 【厳守ルール】
 * 1. 連番複製（-v2〜-v10）を完全廃止。重複は100%スキップする。
 * 2. 既存全記事のスラッグ・タイトル・キーワード類似度（bigram Jaccard >= 0.45）を照合。
 * 3. タイトル前半に検索キーワード（3〜4語複合ロングテール）を配置。
 * 4. H2/H3構造＋コピペ用プロンプト＋ビフォーアフター実例＋関連既存記事への自動内部リンクを出力。
 * 5. data/seo_keyword_backlog.json に追加されたX反応・実務悩みテーマを最優先で消化。
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROMPTS_DIR = path.resolve(__dirname, '../src/content/prompts');
const BACKLOG_FILE = path.resolve(__dirname, '../data/seo_keyword_backlog.json');

const DRY_RUN = process.argv.includes('--dry-run');
const MAX_NEW_ARTICLES = parseInt(process.env.MAX_NEW_ARTICLES || '2', 10);

// 検索意図が明確なニッチ・ロングテール複合キーワード（3〜4語）の標準プール
const BUILTIN_SEO_POOL = [
  {
    category: 'ディレクション',
    slug: 'freelance-rate-negotiation-email-prompt',
    keyword: 'フリーランス 単価交渉 メール 例文 プロンプト',
    title: 'フリーランス単価交渉メールの例文・作成プロンプト【関係を壊さず値上げする型】',
    description: '既存クライアントとの信頼関係を維持したまま、納得感のある理由で単価アップを承諾してもらう交渉メールをChatGPT・Claudeで即作成できるプロンプト。',
    targetModel: 'Claude / ChatGPT',
    timeSaved: '交渉メール作成 1時間 → 5分',
    beforeExample: '「物価高騰のため、来月から単価を1.5倍にさせてください。」（一方的な値上げ通告になり、契約終了リスクが高い）',
    afterExample: '「これまでの成果（CVR改善・納期遵守）と今後の追加価値（改善提案の定例化）をセットで提示し、複数プランから選んでもらう納得型オファー」',
    promptText: `あなたはフリーランスの契約交渉に精通したビジネスコミュニケーション専門家です。
以下の条件をもとに、既存クライアントとの信頼関係を損なわず、前向きに単価改定を承諾してもらえる【単価交渉メール】を作成してください。

【現在の状況】
・職種/業務内容: [例: Web制作・LP運用ディレクション]
・取引期間: [例: 1年2ヶ月]
・これまでの具体的な貢献・成果: [例: LP改善で問い合わせ数1.4倍、納期遅れゼロ]
・現在の単価 → 希望単価: [例: 月額15万円 → 月額20万円]
・改定希望時期: [例: 翌々月から]

【出力要件】
1. 件名案（角が立たず開封される件名を3案）
2. メール本文（感謝 → 実績の振り返り → 改定の背景と今後の追加価値 → 相談の余白）
3. クライアントから「予算が厳しい」と返答された場合の折衷案メール（業務範囲調整プラン）`,
  },
  {
    category: 'LP・コピーライティング',
    slug: 'lp-first-view-catchcopy-chatgpt-prompt',
    keyword: 'LP ファーストビュー キャッチコピー ChatGPT プロンプト',
    title: 'LPファーストビューのキャッチコピーをChatGPTで作るプロンプト【離脱率を下げる5型】',
    description: 'ランディングページの成約率を左右するファーストビュー（FV）のメインコピー・サブコピー・CTA文言を、ターゲットの悩み別に5パターン一括生成するプロンプト。',
    targetModel: 'ChatGPT / Claude',
    timeSaved: 'FVコピー案出し 3時間 → 10分',
    beforeExample: '「あなたのビジネスを加速する次世代ソリューション」（抽象的すぎて3秒で離脱される）',
    afterExample: '「広告費を変えずに問い合わせ数を1.8倍へ。30分で使えるBtoB向けLP改善チェックリスト」（誰の何をどう変えるかが1秒で伝わる）',
    promptText: `あなたは成約率（CVR）改善を専門とするセールスコピーライターです。
以下の商品情報をもとに、訪問者が3秒で「自分のためのページだ」と確信する【LPファーストビュー（FV）構成案】を5パターン作成してください。

【商品情報】
・商品名/サービス名: [例: 中小企業向けSNS採用支援パック]
・ターゲット読者: [例: 求人媒体に年100万円払っても応募が来ない地方の経営者]
・最大の強み・実績: [例: 導入3ヶ月で応募数3倍、採用単価60%削減]
・提供オファー: [例: 無料の採用アカウント診断]

【出力要件（5つの切り口で各1セット）】
1. 損失回避型（放置するリスクを突きつける）
2. 具体的な数字・実績型（ビフォーアフターを数値で示す）
3. 常識破壊型（「まだ〇〇していますか？」で手を止める）
4. 手軽さ・時短型（最短ルートを提示する）
5. 権威性・安心型（失敗したくない心理に寄り添う）

各パターンに「メインコピー（25文字以内）」「サブコピー（50文字以内）」「CTAボタン文言」を必ず含めてください。`,
  },
  {
    category: 'SNS・X運用',
    slug: 'x-profile-bio-rewrite-prompt',
    keyword: 'X プロフィール 書き方 フォロー率 プロンプト',
    title: 'X（旧Twitter）プロフィールの書き方・添削プロンプト【フォロー率を上げる構成テンプレート】',
    description: 'インプレッションが増えてもフォローされない原因を特定し、160文字以内で「何者か・どんな得があるか・実績」が一瞬で伝わるXプロフィールへ書き直すプロンプト。',
    targetModel: 'Claude / ChatGPT',
    timeSaved: 'プロフィール設計 2時間 → 5分',
    beforeExample: '「AIとマーケティングが好きです。毎日有益な情報を発信します！フォローお願いします！」（フォローする理由がなく素通りされる）',
    afterExample: '「個人事業主の作業をAIで半減する実戦プロンプトを発信｜月40時間の業務自動化を実現｜無料テンプレート集は固定ポストへ」',
    promptText: `あなたはX（旧Twitter）のアカウント設計を専門とするSNSマーケターです。
以下の現状プロフィールを診断し、プロフィール訪問からのフォロー転換率を最大化する【新プロフィール案（160文字以内）】を3パターン作成してください。

【現在の情報】
・発信テーマ: [例: 個人事業主向けのAI業務自動化]
・ターゲット層: [例: 1人で集客と実務を回すフリーランス]
・実績・一次体験: [例: AI導入でLP制作時間を半分に短縮、クライアント12社支援]
・フォローするメリット: [例: コピペで使える実務プロンプトが毎週手に入る]
・現在のプロフィール文: [ここに貼り付け]

【出力要件】
1. 現在のプロフィールの弱点診断（3点）
2. 改善プロフィール案×3パターン（実務権威型 / 共感ストーリー型 / メリット直球型・すべて160文字以内）
3. プロフィール直下に置くべき「固定ポスト」のテーマ提案`,
  },
  {
    category: 'SEO・ブログ',
    slug: 'seo-longtail-keyword-cluster-prompt',
    keyword: 'SEO ロングテールキーワード 選び方 プロンプト',
    title: 'SEOロングテールキーワードの選び方・記事構成プロンプト【個人サイトでも上位を狙う手順】',
    description: 'ドメインパワーが弱い新規メディアや個人ブログでも検索上位を狙える、競合の少ない3〜4語の複合ロングテールキーワードを体系的に抽出するプロンプト。',
    targetModel: 'Claude / ChatGPT',
    timeSaved: 'KWリサーチ 3時間 → 10分',
    beforeExample: '「AI プロンプト おすすめ」（大手メディアが独占しており新規サイトでは100位圏外）',
    afterExample: '「フリーランス 追加作業 断り方 メール 例文」（検索意図が明確で個人サイトでも1ページ目を狙える）',
    promptText: `あなたは新規メディアの立ち上げを専門とするSEOストラテジストです。
ドメインパワーが弱い初期フェーズのサイトでも検索上位を狙える【3〜4語の複合ロングテールキーワード】を20個抽出し、優先順位を付けてください。

【メディア情報】
・メディアのテーマ: [例: フリーランス・個人事業主向けのAIプロンプト集]
・想定読者: [例: 営業・LP制作・SNS運用を1人でこなす個人事業主]
・最終ゴール（CV）: [例: 無料テンプレート利用 → note購入・個別相談]

【出力要件】
1. 狙うべき3〜4語ロングテールキーワード20選（表形式：KW / 検索意図 / 想定競合の強さ / 記事タイトル案）
2. 最初に着手すべき「最優先5記事」の選定理由
3. 記事同士を繋ぐ内部リンク設計（どの記事からどの記事へリンクすべきか）`,
  },
];

function pad(num) {
  return num < 10 ? `0${num}` : `${num}`;
}

function getBigrams(text) {
  const normalized = text
    .toLowerCase()
    .replace(/[\s　【】「」『』（）()\[\]・、。,.!！?？\-_/]/g, '');
  const set = new Set();
  for (let i = 0; i < normalized.length - 1; i++) {
    set.add(normalized.slice(i, i + 2));
  }
  return set;
}

function jaccardSimilarity(a, b) {
  const setA = getBigrams(a);
  const setB = getBigrams(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function loadExistingArticles() {
  if (!fs.existsSync(PROMPTS_DIR)) {
    fs.mkdirSync(PROMPTS_DIR, { recursive: true });
  }
  const files = fs.readdirSync(PROMPTS_DIR).filter((f) => f.endsWith('.md'));
  return files.map((file) => {
    const slug = file.replace(/\.md$/, '');
    const raw = fs.readFileSync(path.join(PROMPTS_DIR, file), 'utf-8');
    const titleMatch = raw.match(/^title:\s*["']?(.+?)["']?\s*$/m);
    const catMatch = raw.match(/^category:\s*["']?(.+?)["']?\s*$/m);
    return {
      slug,
      title: titleMatch ? titleMatch[1] : slug,
      category: catMatch ? catMatch[1] : '',
    };
  });
}

function loadCandidatePool() {
  const backlog = [];
  if (fs.existsSync(BACKLOG_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(BACKLOG_FILE, 'utf-8'));
      if (Array.isArray(parsed)) backlog.push(...parsed);
    } catch (e) {
      console.warn('⚠️ seo_keyword_backlog.json の読み込みエラー:', e.message);
    }
  }
  return [...backlog, ...BUILTIN_SEO_POOL];
}

function isDuplicate(candidate, existingArticles) {
  // 1. スラッグ完全一致または連番パターン禁止
  if (/-v\d+$/.test(candidate.slug)) {
    return { duplicate: true, reason: `連番スラッグ禁止 (${candidate.slug})` };
  }
  for (const ex of existingArticles) {
    if (ex.slug === candidate.slug) {
      return { duplicate: true, reason: `スラッグ重複 (${ex.slug})` };
    }
    const sim = jaccardSimilarity(candidate.title, ex.title);
    if (sim >= 0.45) {
      return {
        duplicate: true,
        reason: `タイトル類似度 ${(sim * 100).toFixed(0)}% (${ex.slug})`,
      };
    }
  }
  return { duplicate: false, reason: null };
}

function buildInternalLinks(category, existingArticles) {
  const sameCat = existingArticles.filter((a) => a.category === category);
  const others = existingArticles.filter((a) => a.category !== category);
  const picks = [...sameCat.slice(0, 2), ...others.slice(0, 1)].slice(0, 3);
  if (picks.length === 0) return '';
  const lines = picks.map(
    (a) => `- [${a.title}](/prompt-hub/prompt/${a.slug}/)`
  );
  return `\n## 関連するおすすめプロンプト\n\n${lines.join('\n')}\n`;
}

async function generateWeeklySeoPrompts() {
  console.log(`🚀 重複ゼロ・SEO特化記事生成エンジンを起動します (DRY_RUN=${DRY_RUN}, MAX=${MAX_NEW_ARTICLES})`);
  const existing = loadExistingArticles();
  console.log(`📚 既存オリジナル記事数: ${existing.length}本`);

  const candidates = loadCandidatePool();
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  let generatedCount = 0;

  for (const item of candidates) {
    if (generatedCount >= MAX_NEW_ARTICLES) break;

    const check = isDuplicate(item, existing);
    if (check.duplicate) {
      console.log(`⏭️ スキップ [重複防止ゲート]: ${item.slug} — ${check.reason}`);
      continue;
    }

    const internalLinks = buildInternalLinks(item.category, existing);
    const bodyContent = `## このプロンプトで解決できる悩み

「**${item.keyword}**」で検索してこの記事にたどり着いた方は、毎回ゼロから文章や構成を悩み、実務の時間を削られているはずです。本プロンプトを使えば、必要項目を埋めてコピペするだけで実務レベルのたたき台が数分で完成します。

## ビフォー・アフター実例

- **Before（よくある失敗例）**: ${item.beforeExample}
- **After（プロンプト適用後）**: ${item.afterExample}

## 使い方の手順

1. 上のプロンプトをワンクリックでコピーし、ChatGPTまたはClaudeに貼り付けます。
2. 角括弧で示した入力項目に、自分の案件の具体情報を入れます。数字、期限、相手の立場を1つでも入れると出力の精度が上がります。
3. 出力されたたたき台を確認し、固有名詞と過去のやり取りを自分の言葉で2割ほど直してから使います。
4. 期待と違う出力が出たら、不足している前提条件を1行追加して再生成します。最初から書き直すより速く仕上がります。

## よくある失敗パターンと対処

- 入力情報が抽象的で、一般論しか返ってこない場合は、対象読者と目的を1行ずつ追加してください。
- 出力が長すぎる場合は、文字数や項目数の上限を指定して再生成してください。
- トーンが合わない場合は、過去に自分が書いた文章を1つ例として添えると寄せられます。

## 出力精度を上げる3つのコツ

1. **具体的な数字を入れる**: 期間・金額・実績などの一次情報を1つでも入れると、AIの出力が一気に実務品質へ跳ね上がります。
2. **ターゲットの状況を1行で補う**: 相手の立場や予算感を添えることで、的外れな一般論を防げます。
3. **出力後はそのまま使わず2割だけ自分の言葉に直す**: 固有名詞や過去のやり取りを1行足すだけで、人間味のある信頼される文章に仕上がります。
${internalLinks}`;

    const markdownContent = `---
title: "${item.title.replace(/"/g, '\\"')}"
description: "${item.description.replace(/"/g, '\\"')}"
category: "${item.category}"
targetModel: "${item.targetModel}"
timeSaved: "${item.timeSaved}"
pubDate: ${dateStr}
noteUrl: "${item.noteUrl || 'https://note.com/prompthub_ai/n/nc6b607bb25be'}"
promptText: |
${item.promptText.split('\n').map((line) => '  ' + line).join('\n')}
---

${bodyContent}
`;

    if (DRY_RUN) {
      console.log(`🧪 [DRY-RUN] 生成予定: ${item.slug}.md | KW: ${item.keyword}`);
    } else {
      const filePath = path.join(PROMPTS_DIR, `${item.slug}.md`);
      fs.writeFileSync(filePath, markdownContent, 'utf-8');
      console.log(`✅ [${generatedCount + 1}/${MAX_NEW_ARTICLES}] 生成完了: ${item.slug}.md`);
    }

    existing.push({ slug: item.slug, title: item.title, category: item.category });
    generatedCount++;
  }

  if (generatedCount === 0) {
    console.log('ℹ️ 重複のない新規テーマがバックログにないため、記事生成をスキップしました（重複記事は絶対に作成しません）。');
  } else {
    console.log(`🎉 完了: ${generatedCount}本の新規ロングテールSEO記事を処理しました。`);
  }
}

generateWeeklySeoPrompts().catch((err) => {
  console.error('❌ エラー:', err);
  process.exit(1);
});
