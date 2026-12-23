"use client";
import { useSyncExternalStore } from "react";
import { Creator } from "../components/creator";
import { Recipient } from "../components/recipient";

function subscribe(change: () => void) {
  window.addEventListener("hashchange", change);
  return () => window.removeEventListener("hashchange", change);
}
function route() {
  return location.pathname + location.hash;
}
export default function Home() {
  const path = useSyncExternalStore(subscribe, route, () => "");
  if (!path) return <div className="waiting" />;
  return path === "/" ? <Creator /> : <Recipient key={path} path={path} />;
}
