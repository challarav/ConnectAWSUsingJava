# React S3 File Manager

React frontend for the existing Spring Boot S3 controller.

## Requirements
- Node.js compatible with Vite 6 (Node.js 18+ or 20+)
- Spring Boot running at `http://localhost:8080`
- Controller base path: `/api/aws/s3`

## Run on Windows PowerShell
```powershell
cd react-s3-manager
npm install
npm run dev
```
Open http://localhost:5173

## API contract
- `POST /api/aws/s3/upload` with multipart form-data field named `file` -> plain text response
- `GET /api/aws/s3/files` -> JSON array of S3 object key strings
- `GET /api/aws/s3/download?fileName=<URL-encoded key>` -> binary bytes

The Vite development proxy forwards `/api` to `http://localhost:8080` without changing the path. No browser-side AWS credentials are needed.

## Preview
PDFs, images and plain text formats are previewed using the existing download API. Other types offer download only. MIME types are inferred from extensions because the backend sends bytes without content-type metadata. Preview requires the browser to support the format. S3 keys may include UUID prefixes and paths.

## Production
The Vite proxy works only in development. Configure your production web server to forward `/api` to Spring Boot, or configure a secure backend URL with appropriate CORS. Protect your Spring Boot endpoints with authentication/authorization before public deployment. For large files, stream on the backend rather than loading full content into memory.
