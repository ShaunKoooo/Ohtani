// 桌號是純代號（21、5B、B1）才加「桌」；像「樂亭」這種名稱就原樣顯示
export const isNamedTable = (t: string) => /[^\x20-\x7E]/.test(t) || t.endsWith('桌')

export const tableLabel = (t?: string | null) => {
  if (!t) return ''
  return isNamedTable(t) ? t : `${t} 桌`
}
