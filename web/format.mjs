import {formatWithCursor} from 'prettier/standalone'
import babel from 'prettier/plugins/babel'
import estree from 'prettier/plugins/estree'

// Share the same layout between published examples and playground edits.
export async function formatScript(text,cursorOffset=-1) {
  const {formatted,cursorOffset:cursor}=await formatWithCursor(text,{
    parser:'babel',plugins:[babel,estree],cursorOffset,
    printWidth:62,tabWidth:2,semi:false,trailingComma:'all'
  })
  return {text:formatted.trimEnd(),cursor}
}
