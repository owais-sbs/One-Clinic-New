# Google Reviews Integration Setup

This guide will help you integrate Google reviews into your admin reviews page.

## Prerequisites

1. A Google Cloud Platform account
2. Your business listed on Google My Business

## Step 1: Get Google Places API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **Places API**:
   - Go to "APIs & Services" > "Library"
   - Search for "Places API"
   - Click "Enable"
4. Create API credentials:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "API Key"
   - Copy the API key

## Step 2: Find Your Google Place ID

### Method 1: Using Place ID Finder
1. Go to [Place ID Finder](https://developers.google.com/maps/documentation/javascript/examples/places-placeid-finder)
2. Search for your business
3. Copy the Place ID

### Method 2: Using Google Maps
1. Open [Google Maps](https://www.google.com/maps)
2. Search for your business
3. Click on your business
4. Look at the URL - the Place ID is in the URL after `!1s` or you can extract it from the share link

### Method 3: From Your Screenshot
Based on your screenshot showing "OneClinic" with a 5.0 rating, you need to:
1. Search for "OneClinic" on Google Maps
2. Get the Place ID from the URL or share link

## Step 3: Configure Environment Variables

Add these variables to your `.env` file:

```env
GOOGLE_PLACES_API_KEY=your_actual_api_key_here
GOOGLE_PLACE_ID=your_actual_place_id_here
```

## Step 4: Restart Your Development Server

```bash
npm run dev
```

## Step 5: View Reviews

Navigate to `http://localhost:3000/admin/reviews` and you should see:
- Patient reviews from your database
- Google reviews from Google My Business
- Combined statistics
- Filter by rating
- Tab to switch between all reviews, patient reviews, and Google reviews

## Features

✅ Combined view of patient and Google reviews
✅ Separate tabs for filtering by source
✅ Rating filters (1-5 stars)
✅ Average rating calculation across all reviews
✅ Visual distinction between review types
✅ Author photos for Google reviews
✅ Relative time display for Google reviews

## Troubleshooting

### No Google reviews showing
- Check that your API key is valid
- Verify the Place ID is correct
- Ensure Places API is enabled in Google Cloud Console
- Check browser console for error messages

### API quota exceeded
- Google Places API has usage limits
- Consider implementing caching to reduce API calls
- Check your quota in Google Cloud Console

## Security Notes

- Never commit your `.env` file to version control
- Keep your API key secure
- Consider restricting your API key to specific domains in production
- Monitor API usage in Google Cloud Console
