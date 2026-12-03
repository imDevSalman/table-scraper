
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export interface ScrapedItem {
    name: string;
    lastUpdated: string;
    url: string;
    thumbnail: string;
}

interface Metadata {
    key: string;
    value: string;
}

@Injectable({
    providedIn: 'root'
})
export class Scrapper {

    // =============================================
    // WEBSITE CONFIGURATION
    // =============================================

    private readonly BASE_URL = '';

    private readonly ENDPOINT = '/';

    private readonly SOURCE_URL = new URL(
        this.ENDPOINT,
        this.BASE_URL
    ).href;

    private readonly PHOTOS_PATH = '/photos/';

    // =============================================
    // DATABASE CONFIGURATION
    // =============================================

    private readonly DB_NAME = 'WebsiteScraperDB';
    private readonly DB_VERSION = 1;

    private readonly ITEMS_STORE = 'items';
    private readonly META_STORE = 'metadata';

    private readonly LAST_FETCHED_KEY = 'lastFetched';

    private readonly ONE_DAY = 24 * 60 * 60 * 1000;

    private dbPromise?: Promise<IDBDatabase>;

    constructor(private http: HttpClient) { }

    // =============================================
    // DATABASE
    // =============================================

    private openDatabase(): Promise<IDBDatabase> {

        if (this.dbPromise) {
            return this.dbPromise;
        }

        this.dbPromise = new Promise((resolve, reject) => {

            const request = indexedDB.open(
                this.DB_NAME,
                this.DB_VERSION
            );

            request.onupgradeneeded = () => {

                const db = request.result;

                if (!db.objectStoreNames.contains(this.ITEMS_STORE)) {

                    db.createObjectStore(this.ITEMS_STORE, {
                        keyPath: 'url'
                    });

                }

                if (!db.objectStoreNames.contains(this.META_STORE)) {

                    db.createObjectStore(this.META_STORE, {
                        keyPath: 'key'
                    });

                }

            };

            request.onsuccess = () => {

                const db = request.result;

                db.onversionchange = () => {
                    db.close();
                    this.dbPromise = undefined;
                };

                resolve(db);

            };

            request.onerror = () => {

                this.dbPromise = undefined;

                reject(request.error);

            };

            request.onblocked = () => {

                this.dbPromise = undefined;

                reject(new Error('IndexedDB upgrade blocked'));

            };

        });

        return this.dbPromise;
    }

    // =============================================
    // GET LOCAL ITEMS
    // =============================================

    async getItems(): Promise<ScrapedItem[]> {

        const db = await this.openDatabase();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                this.ITEMS_STORE,
                'readonly'
            );

            const store = transaction.objectStore(
                this.ITEMS_STORE
            );

            const request = store.getAll();

            request.onsuccess = () => {

                const items = request.result as ScrapedItem[];

                items.sort((a, b) =>
                    b.lastUpdated.localeCompare(a.lastUpdated)
                );

                resolve(items);

            };

            request.onerror = () => reject(request.error);

        });
    }

    // =============================================
    // LAST FETCHED
    // =============================================

    async getLastFetched(): Promise<Date | null> {

        const db = await this.openDatabase();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                this.META_STORE,
                'readonly'
            );

            const store = transaction.objectStore(
                this.META_STORE
            );

            const request = store.get(
                this.LAST_FETCHED_KEY
            );

            request.onsuccess = () => {

                const metadata = request.result as Metadata | undefined;

                if (!metadata?.value) {
                    resolve(null);
                    return;
                }

                const date = new Date(metadata.value);

                resolve(
                    Number.isNaN(date.getTime()) ? null : date
                );

            };

            request.onerror = () => reject(request.error);

        });
    }

    // =============================================
    // CHECK REFRESH
    // =============================================

    async shouldRefresh(): Promise<boolean> {

        const lastFetched = await this.getLastFetched();

        if (!lastFetched) {
            return true;
        }

        return (
            Date.now() - lastFetched.getTime()
        ) >= this.ONE_DAY;

    }

    // =============================================
    // SAVE ITEMS
    // =============================================

    private async saveItems(
        items: ScrapedItem[]
    ): Promise<void> {

        const db = await this.openDatabase();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                [this.ITEMS_STORE, this.META_STORE],
                'readwrite'
            );

            const itemStore = transaction.objectStore(
                this.ITEMS_STORE
            );

            const metaStore = transaction.objectStore(
                this.META_STORE
            );

            items.forEach(item => {
                itemStore.put(item);
            });

            metaStore.put({
                key: this.LAST_FETCHED_KEY,
                value: new Date().toISOString()
            } as Metadata);

            transaction.oncomplete = () => resolve();

            transaction.onerror = () => reject(transaction.error);

            transaction.onabort = () => reject(transaction.error);

        });
    }

    // =============================================
    // GENERATE THUMBNAIL URL
    // =============================================

    private generateThumbnail(name: string): string {

        return this.BASE_URL + this.PHOTOS_PATH + encodeURIComponent(name) + '.jpg';

    }

    // =============================================
    // NORMALIZE BASE64 DOWNLOAD URL
    // =============================================

    private normalizeUrl(href: string): string | null {

        try {

            const parsed = new URL(href, this.SOURCE_URL);

            const encoded = parsed.searchParams.get('url2_1');

            if (!encoded) {
                return null;
            }

            const base64 = encoded
                .replace(/-/g, '+')
                .replace(/_/g, '/')
                .padEnd(
                    Math.ceil(encoded.length / 4) * 4,
                    '='
                );

            const binary = atob(base64);

            const bytes = Uint8Array.from(
                binary,
                char => char.charCodeAt(0)
            );

            const decoded = new TextDecoder().decode(bytes);

            const originalUrl = new URL(decoded);

            if (
                originalUrl.protocol !== 'http:' &&
                originalUrl.protocol !== 'https:'
            ) {
                return null;
            }

            return originalUrl.href;

        } catch (error) {

            console.error('URL normalization failed:', error);

            return null;

        }
    }

    // =============================================
    // PARSE HTML
    // =============================================

    private parseHTML(html: string): ScrapedItem[] {

        const parser = new DOMParser();

        const document = parser.parseFromString(
            html,
            'text/html'
        );

        const rows = document.querySelectorAll(
            'table tr.odd, table tr.even, table tbody tr'
        );

        const items: ScrapedItem[] = [];

        rows.forEach(row => {

            const cells = row.querySelectorAll('td');

            if (cells.length < 3) {
                return;
            }

            const name = cells[0].textContent?.trim() || '';

            const lastUpdated = cells[1].textContent?.trim() || '';

            const anchor = cells[2].querySelector('a[href]');

            const href = anchor?.getAttribute('href');

            if (!name || !lastUpdated || !href) {
                return;
            }

            const normalizedUrl = this.normalizeUrl(href);

            if (!normalizedUrl) {
                return;
            }

            items.push({

                name,

                lastUpdated,

                url: normalizedUrl,

                thumbnail: this.generateThumbnail(name)

            });

        });

        return Array.from(
            new Map(
                items.map(item => [item.url, item])
            ).values()
        );

    }

    // =============================================
    // FETCH + SAVE
    // =============================================

    async fetchAndSave(): Promise<ScrapedItem[]> {

        const html = await firstValueFrom(
            this.http.get(this.SOURCE_URL, {
                responseType: 'text'
            })
        );

        const items = this.parseHTML(html);

        if (items.length === 0) {

            throw new Error(
                'No valid records found. Check website HTML structure.'
            );

        }

        await this.saveItems(items);

        return await this.getItems();

    }

}
