import { Fragment } from "react";

/** Splits a line into words the cat can stand on. Reads as normal text. */
export default function Words({ children }: { children: string }) {
  return children.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className="word">{word}</span>
    </Fragment>
  ));
}
