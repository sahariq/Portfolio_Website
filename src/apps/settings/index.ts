// Only the lazily-loaded app is exported here. Import the error boundary from its own file
// so a static import of it does not pull the whole Settings app into the main bundle.
export { Settings } from "./settings"
