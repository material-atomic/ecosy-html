export default () => ({
  template: () => import("./view/$template.html"),
  sidebar: () => import("./view/sidebar.html"),
  header: () => import("./view/header.html"),
  dashboard: () => import("./view/dashboard.html"),
  stat_card: () => import("./view/stat_card.html"),
  recent_activity: () => import("./view/recent_activity.html")
});