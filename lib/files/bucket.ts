// Pieza común (lib/files): the private bucket where every menu keeps its files, and the size limit of one file. They
// live here, not in a module, so a menu that keeps files does not depend on Forms. The first folder of every path is
// the service; each menu has its folder inside ("<service id>/<menu>/...").

/** The private bucket of the files of every menu. The first folder of every path is the service. */
export const FILES_BUCKET = "form-files";
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
