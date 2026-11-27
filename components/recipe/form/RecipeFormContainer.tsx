'use client';

import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import PageHeader from '@/components/page-header';
import { ErrorMessage } from '@/components/common';

interface RecipeFormContainerProps {
  children: React.ReactNode;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  onBack: () => void;
  loading?: boolean;
  error?: string | null;
  /** Whether the form is in edit mode */
  isEditing?: boolean;
  /** Original recipe title for editing */
  recipeTitle?: string;
  /** Whether the fields were prefilled (e.g. from a URL import); shows a save bar at the top */
  prefilled?: boolean;
}

/**
 * Container component for the recipe form with header, error handling, and submission
 */
export default function RecipeFormContainer({
  children,
  onSubmit,
  onBack,
  loading = false,
  error = null,
  isEditing = false,
  recipeTitle,
  prefilled = false,
}: RecipeFormContainerProps) {
  return (
    <div className="container max-w-3xl mx-auto px-4 pt-10 pb-8 md:pt-8">
      {/* Header */}
      <PageHeader>
        <Button variant="ghost" className="bg-card hover:bg-card/70" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Options
        </Button>
      </PageHeader>

      <div className="mb-6">
        <h1 className="text-4xl md:text-5xl mb-2">
          {isEditing ? `Edit Recipe: ${recipeTitle}` : 'Add New Recipe'}
        </h1>
        <p className="text-muted-foreground">
          {isEditing
            ? 'Modify your recipe details and save your changes'
            : 'Create a new recipe for your collection'}
        </p>
      </div>

      {error && (
        <div className="mb-6">
          <ErrorMessage variant="banner" message={error} />
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-6">
        {prefilled && (
          <div className="flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              We filled this in for you. Look it over, or save it as is.
            </p>
            <Button type="submit" disabled={loading} className="sm:shrink-0">
              {loading ? 'Saving...' : 'Save Recipe'}
            </Button>
          </div>
        )}

        {children}

        {/* Submit */}
        <div className="flex gap-4">
          <Button type="submit" size="lg" disabled={loading} className="flex-1">
            {loading ? 'Saving...' : 'Save Recipe'}
          </Button>
        </div>
      </form>
    </div>
  );
}
