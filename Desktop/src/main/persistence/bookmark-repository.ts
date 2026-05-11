import { getStore, persistStore } from './database';
import type { Bookmark } from '../../domain/bookmark';

export interface IBookmarkRepository {
  getAll(): Bookmark[];
  add(bookmark: Bookmark): void;
  remove(id: string): void;
  rename(id: string, title: string): Bookmark | undefined;
}

export class JsonBookmarkRepository implements IBookmarkRepository {
  getAll(): Bookmark[] {
    const store = getStore();
    return store.bookmarks;
  }

  add(bookmark: Bookmark): void {
    const store = getStore();
    store.bookmarks.unshift(bookmark);
    persistStore();
  }

  remove(id: string): void {
    const store = getStore();
    store.bookmarks = store.bookmarks.filter((b) => b.id !== id);
    persistStore();
  }

  rename(id: string, title: string): Bookmark | undefined {
    const store = getStore();
    const bookmark = store.bookmarks.find((b) => b.id === id);
    if (bookmark) {
      bookmark.title = title;
      persistStore();
      return { ...bookmark };
    }
    return undefined;
  }
}
