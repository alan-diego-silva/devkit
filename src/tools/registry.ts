import { lazy } from 'react';
import {
  Braces,
  KeyRound,
  Regex,
  Binary,
  Clock,
  CalendarClock,
  Table2,
  FileJson2,
  Hash,
  GitCompareArrows,
  AlignLeft,
  CaseSensitive,
  ListFilter,
  ShieldCheck,
  Fingerprint,
  Lock,
  FileSearch,
  FolderArchive,
  Code2,
  Database,
  Type,
  FileSpreadsheet,
} from 'lucide-react';
import type { CategoryMeta, ToolDefinition } from '../types/tool';

export const CATEGORIES: CategoryMeta[] = [
  { id: 'developer', colorVar: 'var(--lavender)', icon: Code2 },
  { id: 'data', colorVar: 'var(--acid)', icon: Database },
  { id: 'text', colorVar: 'var(--yellow)', icon: Type },
  { id: 'security', colorVar: 'var(--cyan)', icon: ShieldCheck },
  { id: 'files', colorVar: 'var(--mint)', icon: FolderArchive },
];

export const TOOLS: ToolDefinition[] = [


  // Developer
  {
    id: 'json-formatter',
    category: 'developer',
    icon: Braces,
    featured: true,
    keywords: ['json', 'format', 'pretty', 'minify', 'validate', '格式化', '校验'],
    component: lazy(() => import('./developer/JsonFormatterTool')),
  },
  {
    id: 'jwt-decoder',
    category: 'developer',
    icon: KeyRound,
    keywords: ['jwt', 'token', 'bearer', 'oauth', 'decode', '令牌'],
    component: lazy(() => import('./developer/JwtDecoderTool')),
  },
  {
    id: 'regex-tester',
    category: 'developer',
    icon: Regex,
    featured: true,
    keywords: ['regex', 'regexp', 'pattern', 'match', '正则', '表达式'],
    component: lazy(() => import('./developer/RegexTesterTool')),
  },
  {
    id: 'base64-codec',
    category: 'developer',
    icon: Binary,
    keywords: ['base64', 'url', 'urlencode', 'html', 'entity', '编码', '解码'],
    component: lazy(() => import('./developer/Base64CodecTool')),
  },
  {
    id: 'cron-parser',
    category: 'developer',
    icon: CalendarClock,
    keywords: ['cron', 'crontab', 'schedule', '定时任务'],
    component: lazy(() => import('./developer/CronParserTool')),
  },
  {
    id: 'timestamp-converter',
    category: 'developer',
    icon: Clock,
    keywords: ['unix', 'epoch', 'timestamp', 'date', 'iso', '时间戳'],
    component: lazy(() => import('./developer/TimestampConverterTool')),
  },

  // Data
  {
    id: 'csv-json-converter',
    category: 'data',
    icon: Table2,
    keywords: ['csv', 'json', 'tsv', 'excel', 'table', '表格'],
    component: lazy(() => import('./data/CsvJsonTool')),
  },
  {
    id: 'yaml-json-converter',
    category: 'data',
    icon: FileJson2,
    keywords: ['yaml', 'yml', 'json', 'config', '配置'],
    component: lazy(() => import('./data/YamlJsonTool')),
  },
  {
    id: 'number-base-converter',
    category: 'data',
    icon: Hash,
    keywords: ['hex', 'bin', 'oct', 'dec', 'binary', 'bigint', '进制', '十六进制'],
    component: lazy(() => import('./data/NumberBaseTool')),
  },
  {
    id: 'diff-checker',
    category: 'data',
    icon: GitCompareArrows,
    featured: true,
    keywords: ['diff', 'compare', 'patch', 'text', '对比', '差异'],
    component: lazy(() => import('./data/DiffCheckerTool')),
  },

  // Text
  {
    id: 'word-counter',
    category: 'text',
    icon: AlignLeft,
    keywords: ['word', 'count', 'char', 'cjk', 'reading time', '字数统计', '词频'],
    component: lazy(() => import('./text/WordCounterTool')),
  },
  {
    id: 'case-converter',
    category: 'text',
    icon: CaseSensitive,
    keywords: ['camel', 'snake', 'kebab', 'pascal', 'upper', 'lower', '命名转换'],
    component: lazy(() => import('./text/CaseConverterTool')),
  },
  {
    id: 'text-cleaner',
    category: 'text',
    icon: ListFilter,
    keywords: ['dedupe', 'unique', 'sort', 'trim', 'lines', '去重', '排序'],
    component: lazy(() => import('./text/TextCleanerTool')),
  },
  {
    id: 'markdown-preview',
    category: 'text',
    icon: FileSpreadsheet,
    keywords: ['markdown', 'md', 'html', 'preview', '预览'],
    component: lazy(() => import('./text/MarkdownPreviewTool')),
  },


  // Security
  {
    id: 'password-generator',
    category: 'security',
    icon: ShieldCheck,
    featured: true,
    keywords: ['password', 'passphrase', 'random', 'entropy', '密码'],
    component: lazy(() => import('./security/PasswordGeneratorTool')),
  },
  {
    id: 'hash-generator',
    category: 'security',
    icon: Fingerprint,
    keywords: ['md5', 'sha1', 'sha256', 'sha512', 'checksum', 'digest', '哈希', '校验'],
    component: lazy(() => import('./security/HashGeneratorTool')),
  },
  {
    id: 'uuid-generator',
    category: 'security',
    icon: KeyRound,
    keywords: ['uuid', 'guid', 'ulid', 'nanoid', 'id', '唯一标识'],
    component: lazy(() => import('./security/UuidGeneratorTool')),
  },
  {
    id: 'aes-encrypt',
    category: 'security',
    icon: Lock,
    keywords: ['aes', 'gcm', 'encrypt', 'decrypt', 'crypto', 'pbkdf2', '加密', '解密'],
    component: lazy(() => import('./security/AesEncryptTool')),
  },

  // Files
  {
    id: 'file-inspector',
    category: 'files',
    icon: FileSearch,
    keywords: ['hex', 'magic', 'binary', 'mime', 'header', 'pe', 'elf', '十六进制', '文件头'],
    component: lazy(() => import('./files/FileInspectorTool')),
  },

];

export function getToolById(id: string): ToolDefinition | undefined {
  return TOOLS.find((tool) => tool.id === id);
}
