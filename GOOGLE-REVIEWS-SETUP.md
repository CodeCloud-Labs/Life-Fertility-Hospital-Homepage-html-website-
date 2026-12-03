# Show real Google reviews on the website

The review section is ready. It shows sample cards until you add two values in `js/reviews-config.js`.
It works only when the site is online (https://), not when you open the file from your computer.

## 1. Find your Place ID
1. Open https://developers.google.com/maps/documentation/places/web-service/place-id
2. Search for "Lucknow Institute for Fertility & Endoscopy, Jankipuram".
3. Copy the Place ID (it starts with `ChIJ`).

## 2. Create a Google Maps API key
1. Go to https://console.cloud.google.com and create or choose a project.
2. Turn on billing (Google gives a monthly free credit; check current pricing).
3. APIs & Services > Library: enable **Maps JavaScript API** and **Places API (New)**.
4. APIs & Services > Credentials > Create credentials > API key.
5. Restrict the key: Application restrictions = **Websites**, and add your site, for example `https://www.lifehospitallko.in/*`.
   API restrictions = Maps JavaScript API and Places API (New).

## 3. Paste both values
In `js/reviews-config.js`:

    google: {
      apiKey: 'YOUR_KEY',
      placeId: 'YOUR_PLACE_ID',
      profileUrl: 'https://maps.app.goo.gl/fzmgLo6drCbrnwKp9',
      writeReviewUrl: 'https://search.google.com/local/writereview?placeid=YOUR_PLACE_ID'
    }

Upload the file and open the home page. The section shows up to 5 recent reviews, the star rating and the review count.

## Notes
- Google returns at most 5 reviews per place through this method; they are the ones Google chooses.
- Reviews are shown as Google provides them, with a link to Google Maps. Do not edit or select them.
- Patient testimonials are separate: add them in the same file only with the patient's written permission (`consent: true`).
