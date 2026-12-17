"use client";
import { SearchField } from "@anish-thapa4/forma";

type SearchBarProps = {
  query: string;
  onSearch: (query: string) => void;
};

export default function SearchBar({ query, onSearch }: SearchBarProps) {
  return <SearchField label="Search notes" placeholder="Search notes…" value={query} onChange={onSearch} />;
}
