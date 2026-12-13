declare module "pdfmake/build/pdfmake.js" {
  interface PdfMakeDoc {}
  interface PdfMakeInstance {
    addVirtualFileSystem: (vfs: Record<string, string>) => void
    createPdf: (doc: unknown) => { download: (filename?: string) => void }
  }
  const pdfMake: PdfMakeInstance
  export default pdfMake
}

declare module "pdfmake/build/vfs_fonts.js" {
  const vfs: { pdfMake?: { vfs: Record<string, string> } } & Record<string, string>
  export = vfs
}
