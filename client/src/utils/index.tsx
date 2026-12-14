const capitalize = (sentence: string): string =>
  sentence.length === 0 ? "" : sentence[0].toUpperCase() + sentence.slice(1)

export {
  capitalize
}