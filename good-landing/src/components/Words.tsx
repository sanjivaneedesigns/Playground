import { Fragment } from "react";

/** Splits a line into words the cat can stand on. Reads as normal text. `mark` lists words to underline. */
export default function Words({ children, mark = [] }: { children: string; mark?: number[] }) {
  return children.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className={mark.includes(i) ? "word mark" : "word"}>{word}</span>
    </Fragment>
  ));
}
