import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("_ui", "routes/ui-demo.tsx"),
] satisfies RouteConfig;
