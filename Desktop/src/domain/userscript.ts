export interface UserScript {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly version: string;
  readonly author: string;
  readonly match: string[];
  readonly exclude: string[];
  readonly runAt: 'document-start' | 'document-end' | 'document-idle';
  readonly code: string;
  readonly enabled: boolean;
  readonly installedAt: number;
}

export interface UserScriptMeta {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly version: string;
  readonly author: string;
  readonly match: string[];
  readonly exclude: string[];
  readonly runAt: 'document-start' | 'document-end' | 'document-idle';
  readonly enabled: boolean;
  readonly installedAt: number;
}
