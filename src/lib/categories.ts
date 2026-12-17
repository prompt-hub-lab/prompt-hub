export const CATEGORIES = [
  { name: 'SEO・ブログ', slug: 'seo-blog', description: 'SEO記事構成、キーワード選定、メタディスクリプションなど、検索流入を増やすための実務プロンプト集。コピペでそのまま使えます。' },
  { name: 'SNS・X運用', slug: 'sns-x', description: 'X（旧Twitter）、Threads、Instagram、LINE公式アカウントの運用を効率化する実務プロンプト集。フック量産からプロフィール添削まで。' },
  { name: 'LP・コピーライティング', slug: 'lp-copywriting', description: 'LPのキャッチコピー、セールスレター、顧客の声インタビューなど、成約率を上げるための実務プロンプト集。' },
  { name: 'Claude Code自動化', slug: 'claude-code', description: 'Claude Codeを使った開発・自動化の実務プロンプトとスクリプト集。コミット文生成、テスト生成、議事録整形など。' },
  { name: 'ディレクション', slug: 'direction', description: 'WEB制作・マーケティング現場のディレクション業務を効率化する実務プロンプト集。修正指示の整理、見積もり説明、引き継ぎ文書など。' },
];

export function categorySlug(name: string): string {
  const found = CATEGORIES.find((c) => c.name === name);
  return found ? found.slug : 'direction';
}
