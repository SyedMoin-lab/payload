import { JSOX } from 'jsox'

/**
 * Turns a JSX props string into an object.
 *
 * @example
 *
 * Input: type="info" hello={{heyyy: 'test', someNumber: 2}}
 * Output: { type: 'info', hello: { heyyy: 'test', someNumber: 2 } }
 */
export function extractPropsFromJSXPropsString({
  propsString,
}: {
  propsString: string
}): Record<string, any> {
  const props: Record<string, any> = {}
  let key = ''
  let collectingKey = true

  for (let i = 0; i < propsString.length; i++) {
    const char = propsString[i]

    if (collectingKey) {
      if (char === '=' || char === ' ') {
        if (key) {
          if (char === ' ') {
            props[key] = true
            key = ''
          } else {
            collectingKey = false
          }
        }
      } else {
        key += char
      }
    } else {
      const result = handleValue(propsString, i)
      props[key] = result.value
      i = result.newIndex
      key = ''
      collectingKey = true
    }
  }

  if (key) {
    props[key] = true
  }

  return props
}

function handleValue(propsString: string, startIndex: number): { newIndex: number; value: any } {
  const char = propsString[startIndex]

  if (char === '"') {
    return handleQuotedString(propsString, startIndex)
  } else if (char === "'") {
    return handleQuotedString(propsString, startIndex, true)
  } else if (char === '{') {
    return handleObject(propsString, startIndex)
  } else if (char === '[') {
    return handleArray(propsString, startIndex)
  } else {
    return handleUnquotedString(propsString, startIndex)
  }
}

/**
 * Reads up to the bracket that closes the one at `startIndex`. Brackets inside strings don't count.
 */
function readBracketContent(
  propsString: string,
  startIndex: number,
): { content: string; newIndex: number } {
  const open = propsString[startIndex]
  const close = open === '[' ? ']' : '}'
  let bracketCount = 1
  let quoteChar: null | string = null
  let i = startIndex + 1

  while (i < propsString.length) {
    const char = propsString[i]!

    if (quoteChar) {
      if (char === '\\') {
        i++
      } else if (char === quoteChar) {
        quoteChar = null
      }
    } else if (char === '"' || char === "'" || char === '`') {
      quoteChar = char
    } else if (char === open) {
      bracketCount++
    } else if (char === close && --bracketCount === 0) {
      break
    }
    i++
  }

  return { content: propsString.slice(startIndex + 1, i), newIndex: i + 1 }
}

function handleArray(propsString: string, startIndex: number): { newIndex: number; value: any } {
  const { content, newIndex } = readBracketContent(propsString, startIndex)

  return { newIndex, value: JSOX.parse(`[${content}]`) }
}

function handleQuotedString(
  propsString: string,
  startIndex: number,
  isSingleQuoted = false,
): { newIndex: number; value: string } {
  let value = ''
  let i = startIndex + 1
  while (
    i < propsString.length &&
    (propsString[i] !== (isSingleQuoted ? "'" : '"') || propsString[i - 1] === '\\')
  ) {
    value += propsString[i]
    i++
  }
  return { newIndex: i, value: value.replaceAll('&quot;', '"') }
}

function handleObject(propsString: string, startIndex: number): { newIndex: number; value: any } {
  const { content, newIndex } = readBracketContent(propsString, startIndex)

  return { newIndex, value: JSOX.parse(content) }
}

function handleUnquotedString(
  propsString: string,
  startIndex: number,
): { newIndex: number; value: string } {
  let value = ''
  let i = startIndex
  while (i < propsString.length && propsString[i] !== ' ') {
    value += propsString[i]
    i++
  }
  return { newIndex: i - 1, value }
}
