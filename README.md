# נגזרות הדרכה

אפליקציה לטלפון למעקב אחרי משימות הדרכה שבועיות.

- **הצוות שלי:** משימות השבוע ועץ אלון. כל משימה שמסומנת מוציאה עלים.
- **הגדוד:** פירמידה של הפלוגות. הפלוגה עם אחוז הביצוע הגבוה השבוע נמצאת למעלה. התחרות מתחילה מחדש בכל שבוע.

הקוד כאן בלי נתונים: אין בו שמות, משימות, קודי גישה או כתובת שרת. הכתובת מגיעה מהקישור האישי שמקבלים, ונשמרת בטלפון.

השרת הוא גיליון Google עם הקוד שבתיקייה `server`. האפליקציה שולחת סימונים רק לשרת שמודיע שהוא שומר אותם (`save: true`); מול כל שרת אחר הם נשארים בטלפון.

## פיתוח

```bash
npm install
npm test
npm run build
```

`npm run build` כותב לתיקייה `docs`, וממנה GitHub Pages מגיש את האפליקציה.

Screen transitions: `src/motion.css` and `src/motion.js`, adapted from [transitions.dev](https://transitions.dev) by Jakub Antalik, free to use inside a product under its own licence.
