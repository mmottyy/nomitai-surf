// アプリ全体で使う定数と文言。
// 免責文 DISCLAIMER は、表現チェック(check:wording)の対象外になる唯一の定数。
// この1行の書き方(export const DISCLAIMER = '...';)を変えるときは scripts/check-wording.mjs も合わせて直すこと。
export const DISCLAIMER = 'このアプリはセルフケアと記録のための道具で、医療機器ではありません。病気の診断や治療はできません。体調に不安があるときは、医療機関に相談してください。';

export const APP_NAME = '飲みたいサーフ';

export const DEFAULT_SETTINGS = Object.freeze({
  goal: 'abstain',
  reasons: [],
  timerMinutes: 15,
  currentPhase: 'A',
});

export const MAX_REASONS = 3;
export const TIMER_MIN_MINUTES = 1;
export const TIMER_MAX_MINUTES = 60;

export const SITUATION_TAGS = Object.freeze([
  '疲れた',
  'お腹が空いた',
  'イライラ',
  'さびしい',
  '退屈',
  '仕事のストレス',
  '帰宅直後',
  '食事中',
  '店やコンビニの近く',
  '人と一緒',
  'ひとり',
]);
export const OTHER_TAG_LABEL = 'その他';

export const BODY_SIGNS = Object.freeze([
  '手の震え',
  '寝汗や大量の汗',
  '眠れない',
  '動悸',
  '吐き気',
  '見えないものが見える・聞こえる',
  'けいれん',
]);

export const DRINK_PRESETS = Object.freeze([
  { kind: 'ビール', ml: 350, abv: 5 },
  { kind: 'ビール', ml: 500, abv: 5 },
  { kind: '缶チューハイ', ml: 350, abv: 7 },
  { kind: '缶チューハイ', ml: 500, abv: 9 },
  { kind: '日本酒1合', ml: 180, abv: 15 },
  { kind: 'ワイン1杯', ml: 120, abv: 12 },
  { kind: 'ウイスキーダブル', ml: 60, abv: 40 },
]);

export const OUTCOMES = Object.freeze({
  not_drank: '飲まなかった',
  drank: '飲んだ',
  undecided: 'まだ迷う',
});

export const GOALS = Object.freeze({
  abstain: '断酒',
  reduce: '減酒',
});

export const TEXT = Object.freeze({
  checkin: '来たね。いまの強さはどれくらい?',
  timerStart: (m) => `${m}分だけ、一緒に様子を見よう。`,
  timerDone: (m) => `${m}分たったよ`,
  step1: '4つ数えて吸って、6つ数えて吐く。5回だけ。',
  step2: '飲みたい気持ちは体のどこにある? 喉、胸、手。場所を見つけるだけでいい。',
  step3: (reason) => `あなたが書いた理由:「${reason}」`,
  step4: ['水を一杯', '外を5分歩く', 'シャワー', '誰かにメッセージ'],
  reviewNotDrank: '波をひとつ越えた。記録しておくね。',
  reviewDrank: '記録できたことが次につながる。自分を責めなくていい。',
  reviewUndecided: '迷っている気持ちも、そのまま記録しておくね。',
  bodySupport: [
    '体のサインが出ているかもしれません。これは意志の弱さではなく、体の反応です。',
    '手の震え・汗・眠れない・動悸・吐き気が続くときは、早めに医療機関(内科やアルコール外来など)に相談してください。楽に減らしていく方法があります。',
    'けいれん、意識がもうろうとする、見えないものが見える・聞こえる、といったときは、迷わず119番に電話してください。',
  ],
});

// 相談窓口の欄。掲載する窓口が決まるまで TODO のままにしておく。
export const SUPPORT_CONTACTS_TODO = 'TODO: 相談窓口(掲載先は確認中)';
