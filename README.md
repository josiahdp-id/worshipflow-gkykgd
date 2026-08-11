# Worship Flow - GKY Kelapa Gading

Build a full-stack Worship Planning application. The app requires user authentication, role-based access control, and a relational database.

Visual Style: Use a strict minimalist, black-and-white design aesthetic. Focus on high contrast, clean typography, ample whitespace, and simple borders. Avoid unnecessary colors or gradients.

User Roles & Permissions:

Admin: Can create and manage "Service Models" (e.g., Sunday Service, Wednesday Prayer). Can add and define default Liturgy Components for each model.

Committee: Can view Sunday Services and assign songs/lyrics to the liturgy.

Worship Leader (WL): Can select a liturgy by date/service. Can add custom text notes between components (with rich text controls: size, style, alignment). Can edit songs/lyrics (adjusting size, style, alignment). Can change text size for all other liturgy components.

Singer: Can view the liturgy with a toggle to show or hide the Worship Leader's notes. Can adjust global text sizes for their own readability.

Musician: Has a specialized "Songs-Only" view. Can input and save specific metadata for each song: Key, Style, Tempo, Tone, and personal text notes.

Core Features & Workflows:

Data Syncing: The church usually has 3 Sunday Services on the same date. When the Committee updates the songs/lyrics for one Sunday Service, provide a 1-click sync feature to push those same songs to the other services on that date.

Rich Text Editing: Integrate a rich text editor for the Worship Leader to format their notes and lyrics (bold, italics, alignment, font sizes).

PDF Export: Implement a robust PDF generation feature (using a library like html2pdf.js or jspdf).

Worship Leaders must be able to export their exact formatted view.

Singers must be able to export their view (with or without WL notes).

Database Structure Request: Please set up tables for Users (with roles), ServiceModels, Events (specific dates/times), LiturgyItems (linked to Events), Songs, and MusicianNotes (linked to Songs and specific Musician users).

Please start by building the Admin dashboard to create the first Service Model and the login system to route users based on their role.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://worshipflow-gkykgd.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/520b67f3-e614-41c9-acc1-6135706b4cb3).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
