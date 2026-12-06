/** What a suite's `src/components/<suite>/suite.ts` declares for the registry generator. */

export type ItemInfo = { title: string; description: string };

/**
 * A file of the suite folder, which may sit in a subfolder (`passkey/passkeys.tsx`); `target`
 * renames it on install, inside components/<suite>/.
 */
export type SuiteFile = string | { file: string; target: string };

/** What an item ships: component files, and files of `src/lib/<suite>/` (installed to lib/<suite>/). */
type ItemFiles = { files?: SuiteFile[]; lib?: string[] };

export type Suite = {
  /**
   * The suite's shared item: what every other item of the suite builds on. Without one, each
   * item declares the ui-sdk base packages itself.
   */
  core?: ItemInfo &
    ItemFiles & {
      name: string;
      docs?: string;
      /** CSS shadcn merges into the installing app's global stylesheet. */
      css?: Record<string, Record<string, string>>;
    };
  /** One item per entry; each owns `files`, by default `<name>.tsx` in the suite folder. */
  items: Record<string, ItemInfo & ItemFiles>;
  /** Installs every item of the suite at once, with `file` (e.g. a prefilled hook). */
  bundle?: ItemInfo & { name: string; file: string; target: string; docs?: string };
  /** The note shadcn prints after installing an item, from its exported component. */
  itemDocs?: (item: { name: string; exported: string }) => string;
};

export const defineSuite = (suite: Suite) => suite;
