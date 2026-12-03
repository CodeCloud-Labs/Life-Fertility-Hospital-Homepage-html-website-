/*
  PATIENT REVIEWS & TESTIMONIALS - edit only this file.

  1) LIVE GOOGLE REVIEWS (up to 5, loaded straight from Google)
     - apiKey : Google Maps JavaScript API key with "Places API (New)" enabled.
                Restrict the key to your own website address. Google may charge for use.
     - placeId: the hospital's Google Place ID.
     Works only when the website is online (not when a file is opened from your computer).

  2) PATIENT TESTIMONIALS (your own list)
     Add only real feedback for which the patient has given written permission.
     An entry without consent: true is never shown.

     testimonials: [
       { name: 'Name as the patient agreed to show it',
         text: 'The patient\'s own words',
         about: 'Department (optional)',
         consent: true }
     ]

  While a list is empty, clearly marked sample cards are shown in its place.
*/
window.SITE_REVIEWS = {
  google: {
    apiKey: '',
    placeId: '',
    profileUrl: 'https://maps.app.goo.gl/fzmgLo6drCbrnwKp9',
    writeReviewUrl: ''   /* optional: your "Ask for reviews" link from Google Business Profile */
  },
  testimonials: []
};
