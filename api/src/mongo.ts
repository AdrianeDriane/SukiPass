/** The error code MongoDB gives when a unique index (an email, slug, mobile or code) is already taken. */
const MONGO_DUPLICATE_KEY = 11000;

/** Whether a save failed because a unique index already holds that value. */
export const isDuplicateKey = (err: unknown) => (err as { code?: number }).code === MONGO_DUPLICATE_KEY;
