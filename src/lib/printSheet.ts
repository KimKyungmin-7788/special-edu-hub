/** 인쇄본(.print-sheet)만 인쇄 창으로 — 'PDF로 저장'을 고르면 title 이름의 PDF 파일이 된다. */
export async function printSheet(title: string) {
  // 활동사진 등이 다 불러와진 뒤에 연다(빈 사진 방지)
  const images = Array.from(document.querySelectorAll<HTMLImageElement>(".print-sheet img"))
  await Promise.all(images.map((img) => img.decode().catch(() => {})))
  const prevTitle = document.title
  document.title = title.trim() || "수업 사례"
  document.body.classList.add("printing-sheet")
  const done = () => {
    document.body.classList.remove("printing-sheet")
    document.title = prevTitle
    window.removeEventListener("afterprint", done)
  }
  window.addEventListener("afterprint", done)
  window.print()
}
