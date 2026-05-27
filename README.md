# Your Portion Notification Sender

This backend service receives a notification event, stores the inbox record in Supabase, and sends the matching Firebase Cloud Messaging push to the right target.

## Environment Variables

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`
- `PORT` - optional, defaults to `8787`

## Render Deployment

This service is ready to deploy on Render as a single Node web service using `render.yaml`.

Required Render environment variables:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`

Optional:

- `NOTIFICATION_CLEANUP_INTERVAL_MS` - defaults to `3600000`

Health check:

- `GET /health`

After deployment, point the Flutter app to the hosted backend by setting:

```env
NOTIFICATION_TRIGGER_URL=https://your-service-name.onrender.com
```

## Install

```bash
npm install
```

## Run

```bash
npm start
```

## Health Check

```bash
GET /health
```

## Cleanup Expired Notifications

The server automatically runs the cleanup job on an interval while it is running.

You can also trigger it manually:

```bash
POST /cleanup-notifications
```

This calls the Supabase `delete_expired_notifications()` RPC and removes expired inbox rows.

## Send Notification

```bash
POST /send-notification
Content-Type: application/json
```

Example payload:

```json
{
  "event_name": "listing_approved",
  "user_id": "USER_ID_HERE",
  "title": "Listing approved",
  "message": "Your property listing is now live.",
  "route_name": "marketplace",
  "route_payload": {
    "entity_type": "property",
    "entity_id": "PROPERTY_ID_HERE"
  },
  "priority": "high",
  "delivery_mode": "push",
  "source_type": "admin",
  "source_id": "LISTING_ID_HERE"
}
```

## Trigger A Notification By Event Name

```bash
POST /trigger-event
Content-Type: application/json
```

Example:

```json
{
  "event_name": "listing_approved",
  "user_id": "USER_ID_HERE",
  "entity_type": "property",
  "entity_id": "PROPERTY_ID_HERE"
}
```

The trigger endpoint fills in the title, message, route, category, and priority from the shared event map.

## Topic Rules

- `user_<userId>` for direct user pushes
- `admins` for admin pushes
- `authenticated_users` for broad pushes
