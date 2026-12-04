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
  CaseSensitive,
  ListFilter,
  ShieldCheck,
  Fingerprint,
  FileSearch,
  FolderArchive,
  Code2,
  Database,
  Type,
  FileSpreadsheet,
  Sparkles,
  FlaskConical,
  MessageSquareText,
  Link,
  Server,
  MousePointerClick,
  DatabaseBackup,
  Code,
  Diff,
  Eraser,
  Wrench,
  FileCheck2,
  TriangleAlert,
  ListChecks,
  BookCheck,
  Terminal,
  FileType2,
  Calculator,
  DatabaseZap,
  Network,
  FileCog,
  FileArchive,
  FileCode2,
  ImageOff,
  ScrollText,
  KeySquare,
  BadgeCheck,
  TableProperties,
} from 'lucide-react';
import type { CategoryMeta, ToolDefinition } from '../types/tool';

export const CATEGORIES: CategoryMeta[] = [
  { id: 'developer', colorVar: 'var(--lavender)', icon: Code2 },
  { id: 'ai', colorVar: 'var(--pink)', icon: Sparkles },
  { id: 'testing', colorVar: 'var(--orange)', icon: FlaskConical },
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
    keywords: ['json', 'format', 'pretty', 'minify', 'validate'],
    component: lazy(() => import('./developer/JsonFormatterTool')),
  },
  {
    id: 'jwt-decoder',
    category: 'developer',
    icon: KeyRound,
    keywords: ['jwt', 'token', 'bearer', 'oauth', 'decode'],
    component: lazy(() => import('./developer/JwtDecoderTool')),
  },
  {
    id: 'regex-tester',
    category: 'developer',
    icon: Regex,
    featured: true,
    keywords: ['regex', 'regexp', 'pattern', 'match'],
    component: lazy(() => import('./developer/RegexTesterTool')),
  },
  {
    id: 'base64-codec',
    category: 'developer',
    icon: Binary,
    keywords: ['base64', 'url', 'urlencode', 'html', 'entity'],
    component: lazy(() => import('./developer/Base64CodecTool')),
  },
  {
    id: 'cron-parser',
    category: 'developer',
    icon: CalendarClock,
    keywords: ['cron', 'crontab', 'schedule'],
    component: lazy(() => import('./developer/CronParserTool')),
  },
  {
    id: 'timestamp-converter',
    category: 'developer',
    icon: Clock,
    keywords: ['unix', 'epoch', 'timestamp', 'date', 'iso'],
    component: lazy(() => import('./developer/TimestampConverterTool')),
  },

  {
    id: 'curl-converter',
    category: 'developer',
    icon: Terminal,
    featured: true,
    keywords: ['curl', 'fetch', 'axios', 'python', 'requests', 'http', 'convert', 'devtools'],
    component: lazy(() => import('./developer/CurlConverterTool')),
  },
  {
    id: 'json-to-types',
    category: 'developer',
    icon: FileType2,
    featured: true,
    keywords: ['json', 'typescript', 'interface', 'zod', 'schema', 'types', 'generate'],
    component: lazy(() => import('./developer/JsonToTypesTool')),
  },

  {
    id: 'env-compare',
    category: 'developer',
    icon: KeySquare,
    keywords: ['env', '.env', 'dotenv', 'environment variables', 'config', 'compare', 'missing'],
    component: lazy(() => import('./developer/EnvCompareTool')),
  },
  {
    id: 'url-parser',
    category: 'developer',
    icon: Link,
    keywords: ['url', 'query string', 'parameters', 'encode', 'decode', 'uri', 'parse'],
    component: lazy(() => import('./developer/UrlParserTool')),
  },
  {
    id: 'http-status',
    category: 'developer',
    icon: Server,
    keywords: ['http', 'status', 'code', '404', '500', 'rest', 'api', 'error'],
    component: lazy(() => import('./developer/HttpStatusTool')),
  },

  // AI
  {
    id: 'prompt-builder',
    category: 'ai',
    icon: MessageSquareText,
    featured: true,
    keywords: ['prompt', 'ai', 'llm', 'claude', 'chatgpt', 'gpt', 'template', 'prompt engineering'],
    component: lazy(() => import('./ai/PromptBuilderTool')),
  },

  {
    id: 'token-counter',
    category: 'ai',
    icon: Calculator,
    keywords: ['token', 'tokens', 'cost', 'price', 'llm', 'claude', 'gpt', 'budget'],
    component: lazy(() => import('./ai/TokenCounterTool')),
  },

  {
    id: 'ai-output-cleaner',
    category: 'ai',
    icon: Eraser,
    keywords: ['ai', 'llm', 'markdown', 'code block', 'extract', 'clean', 'smart quotes', 'chatgpt', 'claude'],
    component: lazy(() => import('./ai/AiOutputCleanerTool')),
  },
  {
    id: 'ai-json-repair',
    category: 'ai',
    icon: Wrench,
    featured: true,
    keywords: ['json', 'repair', 'fix', 'ai', 'llm', 'structured output', 'schema', 'trailing comma'],
    component: lazy(() => import('./ai/AiJsonValidatorTool')),
  },

  // QA & testing
  {
    id: 'mock-data',
    category: 'testing',
    icon: DatabaseZap,
    featured: true,
    keywords: ['mock', 'fake', 'faker', 'test data', 'seed', 'fixture', 'csv', 'sql', 'json'],
    component: lazy(() => import('./testing/MockDataTool')),
  },
  {
    id: 'har-viewer',
    category: 'testing',
    icon: Network,
    keywords: ['har', 'network', 'devtools', 'requests', 'http', 'performance', 'debug'],
    component: lazy(() => import('./testing/HarViewerTool')),
  },

  {
    id: 'json-schema',
    category: 'testing',
    icon: FileCheck2,
    featured: true,
    keywords: ['json', 'schema', 'validate', 'validator', 'ajv', 'contract', 'api'],
    component: lazy(() => import('./testing/JsonSchemaTool')),
  },
  {
    id: 'edge-cases',
    category: 'testing',
    icon: TriangleAlert,
    featured: true,
    keywords: ['edge', 'boundary', 'test data', 'luhn', 'credit card', 'iban', 'unicode', 'emoji', 'naughty strings', 'xss', 'sql injection', 'leap year'],
    component: lazy(() => import('./testing/EdgeCasesTool')),
  },
  {
    id: 'log-viewer',
    category: 'testing',
    icon: ScrollText,
    featured: true,
    keywords: ['log', 'logs', 'error', 'stack trace', 'json logs', 'logfmt', 'pino', 'filter', 'debug'],
    component: lazy(() => import('./testing/LogViewerTool')),
  },
  {
    id: 'junit-viewer',
    category: 'testing',
    icon: ListChecks,
    keywords: ['junit', 'xml', 'test report', 'jest', 'pytest', 'maven', 'playwright', 'ci'],
    component: lazy(() => import('./testing/JunitViewerTool')),
  },
  {
    id: 'gherkin',
    category: 'testing',
    icon: BookCheck,
    keywords: ['gherkin', 'cucumber', 'bdd', 'feature', 'given when then', 'lint', 'format', 'specflow'],
    component: lazy(() => import('./testing/GherkinTool')),
  },

  {
    id: 'selector-tester',
    category: 'testing',
    icon: MousePointerClick,
    featured: true,
    keywords: ['css', 'xpath', 'selector', 'locator', 'playwright', 'cypress', 'selenium', 'dom'],
    component: lazy(() => import('./testing/SelectorTesterTool')),
  },

  // Data
  {
    id: 'csv-analyzer',
    category: 'data',
    icon: TableProperties,
    keywords: ['csv', 'tsv', 'analyze', 'duplicates', 'columns', 'data quality', 'profile', 'excel'],
    component: lazy(() => import('./data/CsvAnalyzerTool')),
  },
  {
    id: 'csv-json-converter',
    category: 'data',
    icon: Table2,
    keywords: ['csv', 'json', 'tsv', 'excel', 'table'],
    component: lazy(() => import('./data/CsvJsonTool')),
  },
  {
    id: 'yaml-json-converter',
    category: 'data',
    icon: FileJson2,
    keywords: ['yaml', 'yml', 'json', 'config'],
    component: lazy(() => import('./data/YamlJsonTool')),
  },
  {
    id: 'number-base-converter',
    category: 'data',
    icon: Hash,
    keywords: ['hex', 'bin', 'oct', 'dec', 'binary', 'bigint'],
    component: lazy(() => import('./data/NumberBaseTool')),
  },
  {
    id: 'diff-checker',
    category: 'data',
    icon: GitCompareArrows,
    featured: true,
    keywords: ['diff', 'compare', 'patch', 'text'],
    component: lazy(() => import('./data/DiffCheckerTool')),
  },

  {
    id: 'sql-formatter',
    category: 'data',
    icon: DatabaseBackup,
    keywords: ['sql', 'format', 'beautify', 'minify', 'postgres', 'mysql', 'query'],
    component: lazy(() => import('./data/SqlFormatterTool')),
  },
  {
    id: 'xml-json',
    category: 'data',
    icon: Code,
    keywords: ['xml', 'json', 'convert', 'soap', 'attributes'],
    component: lazy(() => import('./data/XmlJsonTool')),
  },
  {
    id: 'json-diff',
    category: 'data',
    icon: Diff,
    keywords: ['json', 'diff', 'compare', 'difference', 'key order', 'api response'],
    component: lazy(() => import('./data/JsonDiffTool')),
  },

  // Text
  {
    id: 'case-converter',
    category: 'text',
    icon: CaseSensitive,
    keywords: ['camel', 'snake', 'kebab', 'pascal', 'upper', 'lower'],
    component: lazy(() => import('./text/CaseConverterTool')),
  },
  {
    id: 'text-cleaner',
    category: 'text',
    icon: ListFilter,
    keywords: ['dedupe', 'unique', 'sort', 'trim', 'lines'],
    component: lazy(() => import('./text/TextCleanerTool')),
  },
  {
    id: 'markdown-preview',
    category: 'text',
    icon: FileSpreadsheet,
    keywords: ['markdown', 'md', 'html', 'preview'],
    component: lazy(() => import('./text/MarkdownPreviewTool')),
  },


  // Security
  {
    id: 'certificate',
    category: 'security',
    icon: BadgeCheck,
    keywords: ['certificate', 'ssl', 'tls', 'x509', 'pem', 'crt', 'expiry', 'https'],
    component: lazy(() => import('./security/CertificateTool')),
  },
  {
    id: 'password-generator',
    category: 'security',
    icon: ShieldCheck,
    featured: true,
    keywords: ['password', 'passphrase', 'random', 'entropy'],
    component: lazy(() => import('./security/PasswordGeneratorTool')),
  },
  {
    id: 'hash-generator',
    category: 'security',
    icon: Fingerprint,
    keywords: ['md5', 'sha1', 'sha256', 'sha512', 'checksum', 'digest'],
    component: lazy(() => import('./security/HashGeneratorTool')),
  },
  {
    id: 'uuid-generator',
    category: 'security',
    icon: KeyRound,
    keywords: ['uuid', 'guid', 'ulid', 'nanoid', 'id'],
    component: lazy(() => import('./security/UuidGeneratorTool')),
  },

  // Files
  {
    id: 'test-files',
    category: 'files',
    icon: FileCog,
    featured: true,
    keywords: ['test file', 'upload', 'dummy file', 'file size', 'corrupted', 'eicar', 'large file', 'qa'],
    component: lazy(() => import('./files/TestFilesTool')),
  },
  {
    id: 'zip-tool',
    category: 'files',
    icon: FileArchive,
    keywords: ['zip', 'unzip', 'archive', 'jar', 'apk', 'docx', 'xlsx', 'extract', 'compress'],
    component: lazy(() => import('./files/ZipTool')),
  },
  {
    id: 'file-base64',
    category: 'files',
    icon: FileCode2,
    keywords: ['base64', 'data url', 'data uri', 'file', 'encode', 'decode', 'fixture', 'image'],
    component: lazy(() => import('./files/FileBase64Tool')),
  },
  {
    id: 'image-metadata',
    category: 'files',
    icon: ImageOff,
    keywords: ['exif', 'metadata', 'gps', 'location', 'photo', 'privacy', 'strip', 'remove'],
    component: lazy(() => import('./files/ExifTool')),
  },
  {
    id: 'file-inspector',
    category: 'files',
    icon: FileSearch,
    keywords: ['hex', 'magic', 'binary', 'mime', 'header', 'pe', 'elf'],
    component: lazy(() => import('./files/FileInspectorTool')),
  },

];

export function getToolById(id: string): ToolDefinition | undefined {
  return TOOLS.find((tool) => tool.id === id);
}
