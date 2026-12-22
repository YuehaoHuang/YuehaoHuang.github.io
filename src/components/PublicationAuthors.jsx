import { Fragment } from "react";

export default function PublicationAuthors({ authors }) {
  return authors.map(({ text, strong }, index) => {
    const Wrapper = strong ? "strong" : Fragment;
    const parts = text.split(/([*†‡]+)(?=,|$)/u);
    return (
      <Wrapper key={index}>
        {parts.map((part, i) => i % 2 === 1 ? <sup key={i}>{part}</sup> : part)}
      </Wrapper>
    );
  });
}
