"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";

function SkeletonBar({ className = "" }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded bg-muted/60 ${className}`} />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      <Card className="shadow-card dark:shadow-card-dark">
        <CardHeader className="pb-2">
          <SkeletonBar className="h-5 w-32" />
        </CardHeader>
        <CardContent>
          <SkeletonBar className="h-10 w-40 mb-4" />
          <SkeletonBar className="h-4 w-48 mb-6" />
          <div className="bg-muted/30 rounded-lg p-4 mb-4">
            <SkeletonBar className="h-4 w-36 mb-2" />
            <SkeletonBar className="h-8 w-28 mb-4" />
            <SkeletonBar className="h-10 w-full" />
          </div>
          <SkeletonBar className="h-12 w-full" />
        </CardContent>
      </Card>

      <Card className="shadow-card dark:shadow-card-dark">
        <CardHeader>
          <SkeletonBar className="h-5 w-36" />
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center mb-6">
            <div className="animate-pulse rounded-full bg-muted/60 w-[180px] h-[180px]" />
            <SkeletonBar className="h-6 w-24 mt-4" />
            <SkeletonBar className="h-4 w-32 mt-2" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <SkeletonBar className="h-16 w-full rounded-lg" />
            <SkeletonBar className="h-16 w-full rounded-lg" />
          </div>
          <SkeletonBar className="h-2 w-full mt-6 rounded-full" />
        </CardContent>
      </Card>
    </div>
  );
}

export function VestingPageSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <Card key={i} className="shadow-card dark:shadow-card-dark">
          <CardContent className="p-6">
            <div className="flex justify-between items-center mb-4">
              <div>
                <SkeletonBar className="h-5 w-36 mb-2" />
                <SkeletonBar className="h-4 w-24" />
              </div>
              <div className="text-right">
                <SkeletonBar className="h-5 w-24 mb-2" />
                <SkeletonBar className="h-4 w-16" />
              </div>
            </div>
            <SkeletonBar className="h-2 w-full rounded-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function ScheduleDetailSkeleton() {
  return (
    <div className="space-y-6">
      <SkeletonBar className="h-5 w-32" />
      <Card className="shadow-card dark:shadow-card-dark">
        <CardContent className="p-6">
          <div className="flex flex-col items-center mb-6">
            <div className="animate-pulse rounded-full bg-muted/60 w-[200px] h-[200px]" />
            <SkeletonBar className="h-6 w-40 mt-4" />
          </div>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <SkeletonBar className="h-16 w-full rounded-lg" />
            <SkeletonBar className="h-16 w-full rounded-lg" />
            <SkeletonBar className="h-16 w-full rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <SkeletonBar className="h-16 w-full rounded-lg" />
            <SkeletonBar className="h-16 w-full rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <SkeletonBar className="h-16 w-full rounded-lg" />
            <SkeletonBar className="h-16 w-full rounded-lg" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function VaultDetailSkeleton() {
  return (
    <div className="space-y-6">
      <SkeletonBar className="h-5 w-32" />
      <div className="flex items-center gap-2 mb-6">
        <SkeletonBar className="h-8 w-48" />
        <SkeletonBar className="h-6 w-14 rounded-full" />
      </div>
      <Card className="shadow-card dark:shadow-card-dark">
        <CardContent className="p-6">
          <div className="flex flex-col items-center mb-6">
            <div className="animate-pulse rounded-full bg-muted/60 w-[200px] h-[200px]" />
            <SkeletonBar className="h-6 w-40 mt-4" />
          </div>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <SkeletonBar className="h-16 w-full rounded-lg" />
            <SkeletonBar className="h-16 w-full rounded-lg" />
            <SkeletonBar className="h-16 w-full rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <SkeletonBar className="h-16 w-full rounded-lg" />
            <SkeletonBar className="h-16 w-full rounded-lg" />
          </div>
          {/* Cliff info row */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <SkeletonBar className="h-16 w-full rounded-lg" />
            <SkeletonBar className="h-16 w-full rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <SkeletonBar className="h-16 w-full rounded-lg" />
            <SkeletonBar className="h-16 w-full rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <SkeletonBar className="h-16 w-full rounded-lg" />
            <SkeletonBar className="h-16 w-full rounded-lg" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function FormPageSkeleton() {
  return (
    <div className="space-y-6">
      <SkeletonBar className="h-5 w-32" />
      <Card className="shadow-card dark:shadow-card-dark">
        <CardContent className="p-6 space-y-6">
          <div>
            <SkeletonBar className="h-4 w-24 mb-2" />
            <SkeletonBar className="h-10 w-full rounded-md" />
          </div>
          <div>
            <SkeletonBar className="h-4 w-28 mb-2" />
            <SkeletonBar className="h-10 w-full rounded-md" />
          </div>
          <div>
            <SkeletonBar className="h-4 w-32 mb-2" />
            <SkeletonBar className="h-10 w-full rounded-md" />
          </div>
          <SkeletonBar className="h-12 w-full rounded-md" />
        </CardContent>
      </Card>
    </div>
  );
}
