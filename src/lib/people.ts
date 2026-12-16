import type { PublicPerson } from "../../shared/reveal";
import { LEFT_NAME } from "../components/person";

export function nameOf(person: PublicPerson): string {
  return person.kind === "left" ? LEFT_NAME : person.name;
}
