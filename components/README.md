# NovaGaia Learn replacement

## Paste into your existing project

1. Replace only the contents of your existing Learn component with `Learn.jsx`. Keep its existing filename if other files already import it. For a TypeScript project, `Learn.jsx` can remain a JSX component; this delivery uses JavaScript, not TypeScript annotations.
2. Create `learn-content.js` **in the same folder** and paste the supplied content into it. The component imports it as `./learn-content`.
3. Keep the existing page import and `<Learn />` placement. Do not replace your homepage, layout, navigation, wallet code, global CSS, or package configuration.
4. Run your project's existing test command and production build command before publishing. No deployment has been performed.

The code reuses React, Framer Motion, and Tailwind classes already present in your supplied component. No additional runtime library, paid service, account, API key, database, or route is needed. Your existing Tailwind configuration must scan the component's folder, as it did for the original component. If your project forbids JavaScript imports, adapt the two files to its TypeScript conventions before integrating.

## Included behavior

- Six original categories, icons, and descriptions; original introduction, backgrounds, spacing, and habit panel retained.
- 34 original lessons, each with explanation, mechanism, importance, illustrative scenario, practical steps, and takeaway.
- Click a category to open its topics under the cards. Click a topic to read it in that same panel.
- Back to topics, All categories, Previous Lesson, and Next Lesson controls. Previous and Next stay inside the chosen category and are disabled at its boundaries. All category cards remain available above the reader.
- Keyboard-operable native buttons, visible focus, focus restoration when returning, and reduced-motion support.
- Mobile-friendly wrapping and existing responsive grid breakpoints. No account or wallet connection required.
- General educational disclaimer and per-lesson further reading from public-interest sources. Examples are hypothetical. Source links open in a new tab and are labeled accordingly.

The open category and lesson are held only in component state. Reloading resets the view. Browser Back is not repurposed; use the labeled in-section controls. This avoids changing existing site routing or history behavior.

## Maintaining content

Edit `learningPaths` in `learn-content.js`. Each category contains its own `lessons` array. A lesson has a unique ID, title, four explanation paragraphs (`what`, `how`, `why`, `example`), a `steps` array, a `takeaway`, and `references` containing keys from `sources`. Navigation and displayed counts follow the array order automatically.

Sources provide further reading, not endorsements, guarantees, or a claim that they document every hypothetical scenario. Network-specific rules and project facts should be checked against current original records. Review lesson content and source links periodically.

## Verification scope

Only a pasted component was supplied; there is no website checkout, package manifest, lockfile, test suite, Tailwind configuration, or production build configuration in this workspace. Consequently, the actual site's tests and production build cannot be run here.

See `VALIDATION.md` for checks performed against the delivered files. Integration and visual verification in your existing site are still required. Nothing was deployed.
