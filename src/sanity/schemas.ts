import { z } from "zod";

// Zod pieces shared by the Sanity data modules. Content from the CMS is outside input, so it is
// checked like form input even though the Studio validates it too: documents can also arrive by
// import or API.

// Only https. It also rejects schemes like `javascript:` in an href.
export const httpsUrl = z.url({ protocol: /^https$/ });

// An image as the GROQ projections return it: the file's URL and size from `asset->`
export const sanityImage = z.object({
  url: httpsUrl,
  width: z.number(),
  height: z.number(),
});
