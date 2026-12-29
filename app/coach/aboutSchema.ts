import { z } from 'zod';

/* What `about.ts` puts together in the browser, as the server takes it in. The tools pass each part on as it is. */

const part = z.record(z.string(), z.unknown());
export const aboutSchema = z.object({ profile: part, training: part, today: part });
export type About = z.infer<typeof aboutSchema>;
