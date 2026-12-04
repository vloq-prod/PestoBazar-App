// app/(stack)/category/[slug].tsx
import React, { useState, useEffect, useCallback, useRef } from "react";
import { View, StatusBar, StyleSheet, TouchableOpacity } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import { useSharedValue } from "react-native-reanimated";
import { LayoutGrid, List } from "lucide-react-native";
import { useTheme } from "../../../src/theme";
import AppNavbar from "../../../src/components/comman/AppNavbar";
import { useCategory } from "../../../src/hooks/homeHooks";
import { CategoryItem } from "../../../src/types/home.types";
import CategoryRightPanel, {
  ViewMode,
} from "../../../src/components/CategoryDetails/CategoryRightPanel";
import CategorySidebar from "../../../src/components/CategoryDetails/CategorySidebar";
import AddToCartPreview from "../../../src/components/cart/AddToCartPreview";

const CategoryDetails = () => {
  const insets = useSafeAreaInsets();
  const { slug, name, image, selectedSubCategoryId } = useLocalSearchParams();

  const mainCategoryId = Number(slug);
  const initialSelectedSubCategoryId = Number(selectedSubCategoryId);
  const { colors } = useTheme();
  const { categories, mainCategory, loading: catLoading } = useCategory(mainCategoryId);
  const hasAppliedInitialSelectionRef = useRef(false);
  const [productCount, setProductCount] = useState(0);
  const cartPreviewVisible = useSharedValue(1);

  const [selectedCategory, setSelectedCategory] = useState<CategoryItem | null>(
    null,
  );
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  const categoriesWithAll: CategoryItem[] = React.useMemo(() => {
    if (!categories || categories.length === 0) return [];

    const parentImage =
      mainCategory?.[0]?.category_image ||
      mainCategory?.[0]?.s3_image_path ||
      (typeof image === "string" ? image : "") ||
      "";

    const allItem: CategoryItem = {
      id: 0,
      slug: "all",
      category_name: "All",
      category_image: parentImage,
      s3_image_path: parentImage,
    };

    return [allItem, ...categories];
  }, [categories, mainCategory, image]);

  useEffect(() => {
    if (categoriesWithAll.length === 0) return;

    if (
      !hasAppliedInitialSelectionRef.current &&
      initialSelectedSubCategoryId &&
      categories.length > 0
    ) {
      const matchedSubCategory = categories.find(
        (item) => item.id === initialSelectedSubCategoryId,
      );

      hasAppliedInitialSelectionRef.current = true;

      if (matchedSubCategory) {
        setSelectedCategory(matchedSubCategory);
        return;
      }
    }

    if (selectedCategory === null) {
      setSelectedCategory(categoriesWithAll[0]);
    }
  }, [
    categories,
    categoriesWithAll,
    initialSelectedSubCategoryId,
    selectedCategory,
  ]);

  const hasSidebar = categories.length > 0;
  const hasSubcategories = hasSidebar;

  const categoryId = React.useMemo(() => {
    if (!hasSidebar) return String(mainCategoryId);

    if (!selectedCategory || selectedCategory.id === 0) {
      return String(mainCategoryId);
    }

    return String(selectedCategory.id);
  }, [selectedCategory, hasSidebar, mainCategoryId]);

  const apiCategoryName = mainCategory?.[0]?.category_name;
  const categoryTitle =
    apiCategoryName ||
    (typeof name === "string"
      ? name
      : Array.isArray(name)
        ? name[0]
        : "Category");

  const handleSelect = useCallback((item: CategoryItem) => {
    setSelectedCategory(item);
  }, []);

  useEffect(() => {
    console.log("📂 [CategoryDetails] Debug:", {
      params: { slug, name, image, selectedSubCategoryId },
      mainCategoryId,
      isMainCategoryIdNaN: Number.isNaN(mainCategoryId),
      categoryId,
      catLoading,
      categoriesCount: categories?.length ?? 0,
      mainCategory,
      selectedCategory,
      productCount,
    });
  }, [
    slug,
    name,
    image,
    selectedSubCategoryId,
    mainCategoryId,
    categoryId,
    catLoading,
    categories,
    mainCategory,
    selectedCategory,
    productCount,
  ]);

  const toggleViewMode = useCallback(() => {
    setViewMode((prev) => (prev === "grid" ? "list" : "grid"));
  }, []);

  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent
      />

      <AppNavbar 
        title={String(categoryTitle)} 
        showBack 
        count={productCount} 
        rightComponent={
          <TouchableOpacity
            onPress={toggleViewMode}
            style={{
              padding: 6,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: colors.primary,
              backgroundColor: colors.primary + "12",
            }}
          >
            {viewMode === "grid" ? (
              <LayoutGrid size={20} color={colors.primary} />
            ) : (
              <List size={20} color={colors.primary} />
            )}
          </TouchableOpacity>
        }
      />

      <View style={styles.body}>
        {/* ✅ Sidebar */}
        {hasSidebar && (
          <CategorySidebar
            categories={categoriesWithAll}
            loading={catLoading}
            selectedSlug={selectedCategory?.slug?.toString() ?? null}
            onSelect={handleSelect}
          />
        )}

        {/* ✅ Right Panel */}
        <CategoryRightPanel
          selectedCategory={selectedCategory}
          categoryId={categoryId}
          viewMode={viewMode}
          onToggleView={toggleViewMode}
          hasSidebar={hasSidebar}
          hasSubcategories={hasSubcategories}
          mainCategoryId={mainCategoryId}
          cartPreviewVisible={cartPreviewVisible}
          onCountChange={setProductCount}
        />
      </View>

      <AddToCartPreview
        pbandroid={Math.max(insets.bottom, 20) + 12}
        pbios={insets.bottom + 20}
      />
    </SafeAreaView>
  );
};

export default CategoryDetails;

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { flex: 1, flexDirection: "row" },
});
