/* Hours shown on the site (India time). Edit here; no other file needs changing.
   A doctor listed with {} follows the hospital hours. To change one doctor, list only the days that differ:
     'dr-deepti-gupta': { wed: null, sat: ['10:00', '14:00'] }   (null = no clinic that day)
   Use the exact days the doctor consults. Leave {} until those days are confirmed. */
window.SITE_AVAILABILITY = {
  timezone: 'Asia/Kolkata',
  hospital: { mon: ['09:00', '21:00'], tue: ['09:00', '21:00'], wed: ['09:00', '21:00'], thu: ['09:00', '21:00'], fri: ['09:00', '21:00'], sat: ['09:00', '21:00'], sun: ['09:00', '17:00'] },
  doctors: { 'dr-deepti-gupta': {} }
};
