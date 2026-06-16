uild a consistent Medium-style UI system that can generate any page (feed, article, profile, settings, etc.) using the same visual language.

This is not page-specific.
This defines rules, constraints, and reusable patterns.

🧠 CORE DESIGN PRINCIPLES
1. Content-First Layout
UI must prioritize readability over decoration
Avoid visual noise
Every element must justify its existence

👉 If it doesn’t improve reading → remove it

2. Minimalism with Hierarchy
Use contrast, spacing, and typography instead of borders or colors
Clear visual priority:
Title
Content
Metadata
Actions
3. Predictable Structure

All pages must follow:

[Top Navbar]

[Left Sidebar] [Main Content] [Right Sidebar]
Left: navigation
Center: primary content
Right: contextual/secondary info
🎨 DESIGN TOKENS (GLOBAL RULES)
Colors
--text-primary: #242424;
--text-secondary: #6B6B6B;
--border: #E6E6E6;
--background: #F9F9F9;
--accent: #1A8917;
--hover: rgba(0,0,0,0.05);
Typography
Font System
Headings → "Charter", serif
Body → "Inter", sans-serif
Scale
Title XL → 32–40px (bold)
Title → 22–28px (bold)
Subtitle → 16–18px (regular, gray)
Body → 16px
Meta → 13px (muted)
Rules
Line height: 1.5–1.8
Max content width: ~680px

👉 If text looks cramped → you failed

Spacing System (STRICT)
4px
8px
12px
16px
24px
32px
48px

Rules:

Vertical spacing > horizontal spacing
Sections must “breathe”
No arbitrary values
🧱 UNIVERSAL COMPONENT PATTERNS
🔹 1. NAVIGATION SYSTEM
Sidebar
Fixed width (~240px)
Vertical stack
Icon + label
Behavior
Active item → bold + darker
Hover → light gray background
🔹 2. TOP NAVBAR
Structure
[Logo]   [Search Bar]   [Actions]
Rules
Sticky top
Search = rounded pill
Actions = minimal icons/buttons
🔹 3. CONTENT CONTAINER
Rules
Center column = primary focus
Max width: 680–720px
Always centered
Behavior
Responsive but never too wide
Maintain readability
🔹 4. CARD SYSTEM (Reusable Everywhere)

Used for:

Articles
Lists
Recommendations
Structure
[Header / Author]

[Title]

[Optional Subtitle]

[Metadata Row]

[Optional Image]
Rules
No heavy borders
Use spacing instead of boxes
Divider line between cards
🔹 5. METADATA ROW
Includes:
Date
Read time
Engagement (claps, comments)
Style
Small text
Muted color
Inline layout
🔹 6. BUTTON SYSTEM
Types
Primary (Accent)
Green background
White text
Rounded pill
Secondary
Outline or light gray
Ghost
No background
Used for subtle actions
🔹 7. TAG / CHIP SYSTEM
Rounded pills
Light gray background
Used for topics, filters
🔹 8. MODAL SYSTEM
Rules
Centered
Overlay background (dimmed)
Rounded corners
Content Structure
[Title]

[Form / Content]

[Actions]
🔹 9. EMPTY STATES
Design
Light gray container
Centered text
Clear CTA button

👉 Never leave blank screens

🔹 10. IMAGE SYSTEM
Rules
Rectangular thumbnails (cards)
Full-width images (articles)
Circular (avatars)
Behavior
Maintain aspect ratio
Never stretch
🎯 INTERACTION RULES
Hover
Subtle only
No aggressive animations
Transitions
150–200ms ease
Clickable Elements
Must clearly indicate interactivity
⚙️ LAYOUT BEHAVIOR
Sticky Elements
Navbar → always sticky
Sidebar → sticky
Right panel → optional sticky
Responsiveness
Desktop First
Full 3-column layout
Tablet
Collapse right sidebar
Mobile
Collapse left sidebar into drawer
🧠 COMPONENT GENERATION LOGIC (IMPORTANT)

When generating any UI:

Identify content type:
Feed
Detail (article)
Profile
Settings
Use existing patterns:
Cards for lists
Content container for reading
Modal for editing
Apply:
Typography scale
Spacing system
Color tokens

👉 Never invent new styles

🚫 HARD CONSTRAINTS
No random border radius values
No inconsistent spacing
No bright colors outside accent
No heavy shadows
No UI clutter
🧠 FINAL AGENT DIRECTIVE

Build UI by combining reusable patterns, NOT by designing new layouts.

If something is unclear:

Reuse closest existing pattern
Do not improvise new styles