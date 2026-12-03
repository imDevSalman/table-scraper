
import { Component, OnInit } from '@angular/core';

import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  ToastController,
  IonIcon,
  IonButton,
  IonLabel,
  IonList,
  IonSpinner,
  IonItem,
  IonButtons
} from '@ionic/angular';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  refreshOutline,
  cloudDoneOutline,
  calendarOutline,
  downloadOutline,
  chevronBackOutline,
  chevronForwardOutline,
  folderOpenOutline,
  alertCircleOutline,
  cloudOfflineOutline
} from 'ionicons/icons';

import { addIcons } from 'ionicons';

import {
  ScrapedItem,
  Scrapper
} from '../services/scrapper';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],

  imports: [
    CommonModule,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonIcon,
    IonButton,
    IonLabel,
    IonList,
    IonSpinner,
    IonItem,
    IonButtons
  ]
})
export class HomePage implements OnInit {

  // ==================================================
  // DATA
  // ==================================================

  items: ScrapedItem[] = [];

  lastFetched: Date | null = null;

  loading = true;

  refreshing = false;

  errorMessage = '';

  // ==================================================
  // PAGINATION
  // ==================================================

  currentPage = 1;

  pageSize = 20;

  // get totalPages(): number {

  //   return Math.ceil(
  //     this.items.length / this.pageSize
  //   );

  // }

  // get paginatedItems(): ScrapedItem[] {

  //   const startIndex =
  //     (this.currentPage - 1) * this.pageSize;

  //   return this.items.slice(
  //     startIndex,
  //     startIndex + this.pageSize
  //   );

  // }

  // get startRecord(): number {

  //   if (this.items.length === 0) {
  //     return 0;
  //   }

  //   return (
  //     (this.currentPage - 1) * this.pageSize
  //   ) + 1;

  // }

  // get endRecord(): number {

  //   return Math.min(
  //     this.currentPage * this.pageSize,
  //     this.items.length
  //   );

  // }

  constructor(
    private scraper: Scrapper,
    private toastController: ToastController
  ) {

    addIcons({
      'refresh-outline': refreshOutline,
      'cloud-done-outline': cloudDoneOutline,
      'calendar-outline': calendarOutline,
      'download-outline': downloadOutline,
      'chevron-back-outline': chevronBackOutline,
      'chevron-forward-outline': chevronForwardOutline,
      'folder-open-outline': folderOpenOutline,
      'alert-circle-outline': alertCircleOutline,
      'cloud-offline-outline': cloudOfflineOutline
    });

  }

  // ==================================================
  // INITIALIZATION
  // ==================================================

  async ngOnInit(): Promise<void> {

    try {

      // Show cached records immediately.
      await this.loadLocalData();

      // Automatic refresh after 24 hours.
      if (await this.scraper.shouldRefresh()) {

        await this.refreshData(false);

      }

    } catch (error) {

      console.error('Initialization error:', error);

      if (this.items.length === 0) {

        this.errorMessage =
          'Unable to load data. Please try again.';

      }

    } finally {

      this.loading = false;

    }

  }

  // ==================================================
  // LOAD INDEXEDDB DATA
  // ==================================================

  async loadLocalData(): Promise<void> {

    try {

      this.items = await this.scraper.getItems();

      this.lastFetched =
        await this.scraper.getLastFetched();

      this.validateCurrentPage();

      console.log(
        'Loaded local data:',
        this.items
      );

    } catch (error) {

      console.error(
        'IndexedDB read error:',
        error
      );

      this.errorMessage =
        'Unable to read locally stored data.';

    }

  }

  // ==================================================
  // REFRESH DATA
  // ==================================================

  async refreshData(showToast = true): Promise<void> {

    if (this.refreshing) {
      return;
    }

    this.refreshing = true;

    this.errorMessage = '';

    let success = false;

    try {

      this.items = await this.scraper.fetchAndSave();

      this.lastFetched =
        await this.scraper.getLastFetched();

      // Start from first page after successful refresh.
      this.currentPage = 1;

      success = true;

      console.log(
        'Data refreshed successfully:',
        this.items
      );

    } catch (error) {

      console.error(
        'Refresh error:',
        error
      );

      this.errorMessage =
        'Failed to update data. Showing saved records.';

      // Keep existing cached records.
      await this.loadLocalData();

    } finally {

      this.refreshing = false;

      this.loading = false;

    }

    if (showToast) {

      this.showToast(
        success
          ? 'Data updated successfully'
          : 'Update failed. Please try again later.',
        success ? 'success' : 'danger'
      );

    }

  }

  // ==================================================
  // PAGINATION
  // ==================================================

  previousPage(): void {

    if (this.currentPage > 1) {

      this.currentPage--;

    }

  }

  nextPage(): void {

    if (this.currentPage < this.totalPages) {

      this.currentPage++;

    }

  }

  goToPage(page: number): void {

    if (
      page >= 1 &&
      page <= this.totalPages
    ) {

      this.currentPage = page;

    }

  }

  // validateCurrentPage(): void {

  //   this.currentPage = Math.min(
  //     this.currentPage,
  //     Math.max(1, this.totalPages)
  //   );

  // }

  // ==================================================
  // TOAST
  // ==================================================

  private async showToast(
    message: string,
    color: string
  ): Promise<void> {

    const toast =
      await this.toastController.create({

        message,

        duration: 2500,

        position: 'bottom',

        color

      });

    await toast.present();

  }

  // ==================================================
  // DISPLAY HELPERS
  // ==================================================

  get formattedLastFetched(): string {

    if (!this.lastFetched) {
      return 'Never';
    }

    return this.lastFetched.toLocaleString(
      undefined,
      {
        dateStyle: 'medium',
        timeStyle: 'short'
      }
    );

  }

  // ==================================================
  // OPEN ORIGINAL URL
  // ==================================================

  openItem(item: ScrapedItem): void {

    window.open(
      item.url,
      '_blank',
      'noopener,noreferrer'
    );

  }

  // ==================================================
  // TRACK BY
  // ==================================================

  trackByUrl(
    index: number,
    item: ScrapedItem
  ): string {

    return item.url;

  }


  searchQuery = '';

  get filteredItems() {
    const query = this.searchQuery.trim().toLowerCase();

    if (!query) {
      return this.items;
    }

    return this.items.filter(item =>
      item.name.toLowerCase().includes(query) ||
      item.lastUpdated.toLowerCase().includes(query) ||
      item.url.toLowerCase().includes(query)
    );
  }

  get totalPages(): number {
    return Math.ceil(this.filteredItems.length / this.pageSize);
  }

  get paginatedItems() {
    const startIndex = (this.currentPage - 1) * this.pageSize;

    return this.filteredItems.slice(
      startIndex,
      startIndex + this.pageSize
    );
  }

  get startRecord(): number {
    return this.filteredItems.length
      ? (this.currentPage - 1) * this.pageSize + 1
      : 0;
  }

  get endRecord(): number {
    return Math.min(
      this.currentPage * this.pageSize,
      this.filteredItems.length
    );
  }

  onSearchChange(): void {
    this.currentPage = 1;
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.currentPage = 1;
  }

  validateCurrentPage(): void {
    this.currentPage = Math.min(
      this.currentPage,
      Math.max(1, this.totalPages)
    );
  }

}
