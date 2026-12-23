// docs/legal/*.md를 문자열로 가져온다(next.config.ts turbopack.rules의 type: "raw")
declare module "*.md" {
  const content: string;
  export default content;
}
