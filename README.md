# Website Scraper

An Ionic Angular application that scrapes website data, extracts direct download links, generates thumbnails, and stores records locally using IndexedDB. Supports offline access, automatic data refresh, search, and pagination.

## Features

- **Web Scraping:** Extracts titles, last-updated dates, and download links from website HTML tables.
- **Direct Download URLs:** Decodes Base64-encoded URLs to bypass intermediary redirect pages.
- **Thumbnails:** Generates thumbnail URLs using the scraped item titles.
- **IndexedDB Storage:** Saves scraped records locally for persistent storage.
- **Offline Access:** Browse previously fetched records without an internet connection.
- **Automatic Refresh:** Checks for updated data every 24 hours.
- **Manual Refresh:** Refresh data whenever needed.
- **Search:** Filter records by title, date, or download URL.
- **Pagination:** Browse records in manageable pages.
- **Error Handling:** Retains cached records when a refresh fails.

## Tech Stack

- Ionic Framework
- Angular
- TypeScript
- HTML & SCSS
- IndexedDB
- Angular HttpClient

## Getting Started

### Prerequisites

- Node.js
- npm
- Ionic CLI

Install Ionic CLI if you don't already have it:

```bash
npm install -g @ionic/cli
```

### Installation

Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
```

Navigate to the project directory:

```bash
cd YOUR_REPOSITORY
```

Install dependencies:

```bash
npm install
```

### Configuration

Configure the source website in the scraper service:

```typescript
private readonly BASE_URL = 'https://example.com';
private readonly ENDPOINT = '/your-endpoint';
private readonly PHOTOS_PATH = '/photos/';
```

Update these values according to the website you want to scrape.

### Run the Application

Start the development server:

```bash
ionic serve
```

The application will be available at:

```text
http://localhost:8100
```

## How It Works

1. Fetches the configured website endpoint using Angular HttpClient.
2. Parses the HTML and extracts item titles, dates, and download links.
3. Decodes Base64-encoded download URLs into their original destinations.
4. Generates thumbnail URLs using the configured photos path.
5. Saves extracted records and fetch timestamps in IndexedDB.
6. Displays cached records immediately when the application opens.
7. Refreshes data automatically when the last successful fetch is at least 24 hours old.

## Project Structure

```text
src/
└── app/
    ├── home/
    │   ├── home.page.html
    │   ├── home.page.scss
    │   └── home.page.ts
    └── services/
        └── scrapper.ts
```

## Notes

- The scraper depends on the source website's HTML structure.
- Changes to the source website may require updates to the parsing logic.
- Thumbnail availability depends on the configured image paths.
- Previously saved records remain accessible if a refresh fails.
- Only scrape websites you are authorized to access.

## License

Choose a license appropriate for your project. If you intend to make it open source, consider the MIT License.
