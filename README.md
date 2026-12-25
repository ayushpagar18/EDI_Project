# AquaFix EDI Project

AquaFix is a municipal water-complaint management platform. Citizens submit complaints with text, a photo, and GPS location; the system verifies the evidence using AI, groups nearby reports into issues, and helps administrators track resolution. The platform separates users by municipal corporation and role.

## Features

- Citizen registration and login with JWT cookie authentication
- Municipal-corporation-based data isolation
- Complaint submission with description, image, and location
- BERT text classification for water-issue categories
- Image verification using YOLO and ResNet models
- Automatic grouping of nearby complaints into one issue
- Upvotes, comments, notifications, and complaint status tracking
- Admin complaint workflow:
  `REPORTED -> ASSIGNED -> IN_PROGRESS -> RESOLVED`
- Append-only issue timeline and MongoDB analytics dashboard
- Admin and Super Admin role management

## Supported Complaint Categories

| Category | BERT label | Verification model |
|---|---|---|
| Pipeline Leak | `PIPE_LEAKAGE` | YOLO |
| Contaminated Water | `CONTAMINATED_WATER` | YOLO |
| Waterlogging | `WATERLOGGING` | ResNet |

The text model also supports an unmapped/unsupported result. Unsupported categories and images that do not match the selected category are rejected.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, React Router, Axios, Recharts |
| Backend | Node.js, Express 5, Mongoose |
| Database | MongoDB |
| Text AI | Python, FastAPI, PyTorch, Hugging Face Transformers BERT |
| Image AI | Python, FastAPI, Ultralytics YOLO, Torchvision ResNet |
| Media Storage | Cloudinary |
| Authentication | JWT access/refresh tokens stored in HTTP-only cookies |

## Architecture

```text
React (Vite) :5173
       |
       v
Express API :5000
       |             |
       |             +--> Cloudinary
       |
       +--> BERT FastAPI :8000
       |
       +--> Image FastAPI :8001
       |
       v
MongoDB (EDI database)
```

## Project Structure

```text
AQUAFIX_TECHNICAL_SPECIFICATION.md  Detailed system specification
BERT model/                         BERT classifier and model archive
Models/                             Waterlogging, leak, and contamination weights
backEnd/
  src/
    controllers/                    Request handlers
    models/                         Mongoose data models
    routes/                         Express REST routes
    middlewares/                    Authentication and admin checks
    utils/                          AI, Cloudinary, severity, and distance helpers
  image_service/                    Image verification FastAPI
  package.json
frontEnd/
  src/
    admin/                          Admin dashboard and complaint management
    user/                           Citizen registration, feed, and posts
    components/                     Shared UI
    context/                        Authentication state
  package.json
my_ml/BERT_Water_Complaint_Classifier/  Alternative trained BERT implementation
```

## Requirements

- Node.js 20 or newer
- npm
- Python 3.10 or newer
- MongoDB Atlas or a local MongoDB instance
- Cloudinary account

For CPU-only image verification, ensure the required model files exist:

```text
Models/pipe_leak_model/best.pt
Models/contamianted_water_model/yolo26n_best.pt
Models/waterlogging_model/best_model.pth
BERT model/model-20261127T100000Z-1-001.zip
```

## Backend Environment

Create `backEnd/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017

ACCESS_TOKEN_SECRET=replace-with-a-long-random-secret
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRET=replace-with-another-long-random-secret
REFRESH_TOKEN_EXPIRY=10d

CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

IMAGE_CLASSIFIER_URL=http://127.0.0.1:8001/verify
```

The backend uses the `EDI` database name and appends it to `MONGODB_URI`.

> Security: Never commit real database passwords, JWT secrets, or Cloudinary credentials. If credentials were previously committed, rotate them before deployment.

## Installation and Startup

Open separate terminals from the project root.

### 1. Install and run the backend

```powershell
cd backEnd
npm install
npm run dev
```

The API starts at `http://localhost:5000`.

### 2. Install and run the BERT service

```powershell
python -m pip install fastapi uvicorn torch transformers
python "BERT model/predict.py" --serve
```

The text-classifier API starts at `http://127.0.0.1:8000`.

### 3. Install and run the image service

```powershell
cd backEnd/image_service
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python image_classifier.py
```

The image-verification API starts at `http://127.0.0.1:8001`.

### 4. Install and run the frontend

```powershell
cd frontEnd
npm install
npm run dev
```

Open `http://localhost:5173`.

## REST API Summary

All routes use the `/api/v1` prefix.

| Area | Main endpoints |
|---|---|
| Users | `/users/register`, `/users/login`, `/users/logout`, `/users/current-user`, `/users/my-posts` |
| Municipal Corporations | `/users/mcs`, `/users/create-mc` |
| Posts | `/posts/classify-text`, `/posts/upload-post`, `/posts/feed`, `/posts/:postId/upvote`, `/posts/:postId/comment` |
| Issues | `/issues`, `/issues/:issueId`, `/issues/:issueId/timeline`, `/issues/:issueId/status`, `/issues/analytics`, `/issues/trending` |
| Notifications | `/notifications`, `/notifications/unread-count`, `/notifications/:notificationId/read` |
| Admin Profile | `/admins/profile/complete` |

Protected routes require an authenticated JWT cookie.

## Complaint Workflow

1. The citizen enters a description, image, and GPS location.
2. Express sends the text to the BERT service.
3. Express sends the image to the category-specific verifier.
4. The complaint is rejected when the text category is unsupported or evidence does not match.
5. The image is uploaded to Cloudinary.
6. Express searches for a nearby issue of the same category and municipal corporation.
7. A matching issue is updated, or a new issue is created.
8. Upvotes, comments, reactions, and status changes update issue severity and notifications.
9. Admin users move the issue through the resolution workflow.

## Data Model

The primary MongoDB collections are:

- `users`
- `municipalcorporations`
- `posts`
- `issues`
- `issuelogs`
- `reactions`
- `comments`
- `notifications`
- `adminprofiles`

Every complaint, user, and issue is associated with a municipal corporation. Issue status history is stored as separate append-only log documents.

## Validation and Build

Frontend build:

```powershell
cd frontEnd
npm run build
npm run lint
```

Backend syntax check:

```powershell
cd backEnd
node --check src/index.js
```

Verify each service:

```text
GET http://localhost:5000/api/v1/hello
GET http://127.0.0.1:8000/health
GET http://127.0.0.1:8001/health
```

## Deployment Notes

- Set production CORS origins instead of allowing unrestricted access.
- Use environment variables for every secret and service URL.
- Deploy frontend and backend origins over HTTPS.
- Prefer managed MongoDB and Cloudinary credentials with least-privilege access.
- Run AI services on hardware that has enough RAM; GPU is optional.
- Add reverse-proxy health checks and restart policies for all services.
- Restrict uploaded file types and retain server-side size limits.

## License

No license is currently declared. Add a license file before publishing or distributing the project.
