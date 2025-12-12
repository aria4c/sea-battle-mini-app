import * as React from "react"
import { cn } from "../../lib/utils.js"

const Tabs = ({ className, defaultValue, value, onValueChange, children, ...props }) => {
  const [activeTab, setActiveTab] = React.useState(value || defaultValue || "");

  React.useEffect(() => {
    if (value !== undefined) {
      setActiveTab(value)
    }
  }, [value])

  const handleChange = (newValue) => {
    setActiveTab(newValue)
    onValueChange?.(newValue)
  }

  return (
    <div className={cn("w-full", className)}>
      {React.Children.map(children, (child) => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child, { activeTab, onTabChange: handleChange })
        }
        return child
      })}
    </div>
  )
}

const TabsList = React.forwardRef(({ className, activeTab, onTabChange, children, ...props }, ref) => {
  // Remove onTabChange and activeTab from props to avoid passing them to DOM
  // But we need to pass them to children (TabsTrigger)
  const { activeTab: _, onTabChange: __, ...restProps } = props;
  return (
    <div
      ref={ref}
      className={cn("inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground", className)}
      role="tablist"
      {...restProps}
    >
      {React.Children.map(children, (child) => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child, { activeTab, onTabChange });
        }
        return child;
      })}
    </div>
  );
})
TabsList.displayName = "TabsList"

const TabsTrigger = React.forwardRef(({ className, value, activeTab, onTabChange, ...props }, ref) => {
  const isActive = activeTab === value
  // Remove onTabChange and activeTab from props to avoid passing them to DOM
  const { activeTab: _, onTabChange: __, ...restProps } = props;
  return (
    <button
      ref={ref}
      type="button"
      role="tab"
      aria-selected={isActive}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
        isActive 
          ? "bg-blue-500/20 text-blue-100 border border-blue-400/30 shadow-sm shadow-blue-500/20 font-semibold" 
          : "text-slate-300/70 hover:bg-white/5 hover:text-slate-200",
        className
      )}
      onClick={() => onTabChange?.(value)}
      {...restProps}
    />
  )
})
TabsTrigger.displayName = "TabsTrigger"

const TabsContent = React.forwardRef(({ className, value, activeTab, ...props }, ref) => {
  if (activeTab !== value) return null
  // Remove activeTab from props to avoid passing it to DOM
  const { activeTab: _, ...restProps } = props;
  return (
    <div
      ref={ref}
      role="tabpanel"
      className={cn("mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", className)}
      {...restProps}
    />
  )
})
TabsContent.displayName = "TabsContent"

export { Tabs, TabsList, TabsTrigger, TabsContent }
