# Lumina Dental

A responsive 5-page website for a modern dental clinic, built with plain HTML, CSS and JavaScript (no frameworks).

## Pages
- **Home** (`index.html`)
- **About Us** (`about.html`): mission, technology, practice video, specialists
- **Blogs** (`blogs.html`): featured post, working category filters and search, newsletter
- **Blog articles**: one page per post (`blog-*.html`), each with its own author, content and recent posts
- **Contact Us** (`contact.html`): form and clinic hours
- **Services** (`services.html`): filterable treatments with the price and length on every card, specialist treatments with starting prices, price table, how it works, FAQ
- **Services, version 1** (`services-1.html`): the earlier Services page without prices on the cards, kept for reference. Not in the menu. (`services-2.html` now forwards to `services.html`.)
- **Home, version 1** (`index-1.html`): the homepage with the earlier specialists section (large photo cards), kept for reference. Not in the menu
- **Home, version 2** (`index-2.html`): the homepage with the profile-card specialists section (education, next free day, "Book with" link), kept for reference. Not in the menu
- **Booking** (`booking.html`, `booking.js`): 4-step appointment booking with prices and lengths on every treatment, a "help me choose" question, an emergency call banner, the soonest free slot, a choice of dentist, times grouped by morning/afternoon/evening, a live booking summary (a bar at the bottom on phones), a review with Edit links, and a confirmation with calendar links, what to bring, reschedule and cancel. Demo only: nothing is sent anywhere
- **Booking, version 1** (`booking-1.html`): the earlier booking page, kept for reference. Not in the menu
- **Career** (`career.html`) and one page per open position (`job-*.html`)

## Features
- Sticky header with an active link that follows the section in view, and a mobile hamburger menu
- Hero, about with count-up stats, services grid, emergency call banner
- Specialists grid, testimonials slider (arrows + swipe on touch screens)
- Contact form with validation; "Book Service" links pre-select the service
- Blog cards and a footer with a large gradient wordmark
- Fade-in on scroll, respects "reduce motion" settings
- Fully responsive: desktop, tablet and mobile

## Run it
Open `index.html` in a browser. No build step.

## Photos
The blog photos (`blog-featured.jpg`, `blog-1.jpg` … `blog-6.jpg`) are AI-generated for this project and already included.

Put these in `assets/images/`. Until a file exists, a soft blue placeholder shows in its place.

| File | Where |
|------|-------|
| `hero.jpg` | Hero background (landscape, subject on the right) |
| `doctor-1.jpg` … `doctor-6.jpg` | Specialists: Dr Wang, Dr Amelie, Dr Alex, Dr Olivia, Dr Dora, Dr Isabella (portrait) |
| `contact.jpg` | Contact section background (dental surgery room) |
| `blog-1.jpg` … `blog-6.jpg` | Blog cards (landscape 16:9) |
| `blog-featured.jpg` | Featured article (smile with dental mirror) |
| `author-david.jpg` | Dr David Tom, article author (square) |
| `about-hero.jpg` | About page hero background |
| `tech-1.jpg` … `tech-3.jpg` | About: 3D scanner, CBCT X-ray, dental laser |
| `services-hero.jpg` | Services page hero |
| `career-hero.jpg` | Career page hero |
| `career-team.jpg` | Career: two team members (16:10) |
| `practice.jpg` | About: practice tour video cover |

Video: put the practice tour at `assets/video/practice.mp4`; the play button on the About page plays it.
