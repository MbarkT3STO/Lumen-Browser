export interface Bookmark {
  readonly id: string;
  readonly url: string;
  readonly title: string;
  readonly createdAt: number;
}

export interface BookmarkCreateParams {
  readonly url: string;
  readonly title: string;
}
