import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView,
  StyleSheet, Text, TextInput, View
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { api, getListingImage } from "../api";
import { CATEGORIES, type Listing } from "../types";

const BLUE = "#0066cc";
const RED = "#d92b2b";

type Props = {
  onOpenListing?: (listing: Listing) => void;
  onOpenMenu?: () => void;
};

function ListingCard({ item, onPress }: { item: Listing; onPress: () => void }) {
  const image = getListingImage(item.slika_url);
  return (
    <Pressable style={styles.listingCard} onPress={onPress}>
      {image ? (
        <Image source={{ uri: image }} style={styles.listingImage} contentFit="cover" />
      ) : (
        <View style={[styles.listingImage, styles.noImage]}>
          <Ionicons name="image-outline" size={34} color="#a3acb8" />
          <Text style={styles.noImageText}>Без фотографије</Text>
        </View>
      )}
      <View style={styles.listingInfo}>
        <Text numberOfLines={2} style={styles.listingTitle}>{item.naslov}</Text>
        <Text style={styles.listingPrice}>
          {Number(item.cena || 0).toLocaleString("sr-RS")} {item.valuta || "RSD"}
        </Text>
        {!!item.mesto && (
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={13} color="#788392" />
            <Text numberOfLines={1} style={styles.locationText}>{item.mesto}</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

export default function HomeScreen({ onOpenListing, onOpenMenu }: Props) {
  const [listings, setListings] = useState<Listing[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("sve");

  const loadListings = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const result = await api.getListings({
        kategorija: category,
        pretraga: search.trim(),
        sortiranje: "najnoviji"
      });
      setListings(result.oglasi || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Огласи тренутно нису доступни.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [category, search]);

  useEffect(() => { loadListings(); }, [loadListings]);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={onOpenMenu} style={styles.menuButton} accessibilityLabel="Otvori meni">
          <Ionicons name="menu" size={25} color={BLUE} />
        </Pressable>
        <Text style={styles.brand}><Text style={styles.brandRed}>ОГЛАС</Text> <Text style={styles.brandBlue}>НА</Text> <Text style={styles.brandYellow}>КЛИК</Text></Text>
        <Pressable style={styles.headerAction} onPress={() => loadListings(true)}>
          <Ionicons name="refresh-outline" size={21} color={BLUE} />
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={19} color="#778392" />
        <TextInput
          value={search}
          onChangeText={setSearch}
          onSubmitEditing={() => loadListings()}
          placeholder="Претражите огласе..."
          placeholderTextColor="#929ba7"
          returnKeyType="search"
          style={styles.searchInput}
        />
        {!!search && (
          <Pressable onPress={() => setSearch("")}>
            <Ionicons name="close-circle" size={19} color="#9aa3af" />
          </Pressable>
        )}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadListings(true)} tintColor={BLUE} />}
        contentContainerStyle={styles.content}
      >
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Категорије</Text>
          <Text style={styles.sectionHint}>Изаберите област</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
          {CATEGORIES.map((item) => {
            const active = category === item.id;
            return (
              <Pressable key={item.id} onPress={() => setCategory(active ? "sve" : item.id)} style={styles.categoryItem}>
                <View style={[styles.categoryIcon, active && styles.categoryIconActive]}>
                  <Image source={{ uri: item.image }} style={styles.categoryImage} contentFit="contain" />
                </View>
                <Text numberOfLines={2} style={[styles.categoryText, active && styles.categoryTextActive]}>{item.title}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={[styles.sectionHeading, styles.listingHeading]}>
          <Text style={styles.sectionTitle}>Најновији огласи</Text>
          <Text style={styles.resultCount}>{listings.length} огласа</Text>
        </View>

        {loading ? (
          <View style={styles.stateBox}><ActivityIndicator size="large" color={BLUE} /><Text style={styles.stateText}>Учитавање огласа...</Text></View>
        ) : error ? (
          <View style={styles.stateBox}>
            <Ionicons name="cloud-offline-outline" size={34} color="#a1aab5" />
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.retryButton} onPress={() => loadListings()}><Text style={styles.retryText}>Покушај поново</Text></Pressable>
          </View>
        ) : listings.length === 0 ? (
          <View style={styles.stateBox}><Ionicons name="file-tray-outline" size={34} color="#a1aab5" /><Text style={styles.stateText}>Нема огласа за приказ.</Text></View>
        ) : (
          <FlatList
            data={listings}
            keyExtractor={(item) => String(item.id)}
            numColumns={2}
            scrollEnabled={false}
            columnWrapperStyle={styles.listingRow}
            renderItem={({ item }) => <ListingCard item={item} onPress={() => onOpenListing?.(item)} />}
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f4f5f7" },
  header: { minHeight: 58, paddingHorizontal: 15, backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#e0e3e7", flexDirection: "row", alignItems: "center", gap: 12 },
  menuButton: { width: 38, height: 40, alignItems: "flex-start", justifyContent: "center" },
  brand: { flex: 1, fontSize: 19, fontWeight: "900", letterSpacing: -0.55 },
  brandRed: { color: "#e53935" },
  brandBlue: { color: "#1769d2" },
  brandYellow: { color: "#d4ad00" },
  headerAction: { width: 38, height: 40, alignItems: "flex-end", justifyContent: "center" },
  searchWrap: { marginHorizontal: 15, marginTop: 13, marginBottom: 5, minHeight: 46, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: "#cfd4da", backgroundColor: "#fff", flexDirection: "row", alignItems: "center", gap: 9 },
  searchInput: { flex: 1, color: "#222", fontSize: 15, paddingVertical: 9 },
  content: { paddingHorizontal: 15, paddingTop: 15, paddingBottom: 30 },
  sectionHeading: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginBottom: 12 },
  sectionTitle: { color: "#202833", fontSize: 19, fontWeight: "750" },
  sectionHint: { color: "#8993a1", fontSize: 12 },
  categories: { gap: 14, paddingBottom: 9, paddingRight: 5 },
  categoryItem: { width: 83, alignItems: "center", gap: 7 },
  categoryIcon: { width: 62, height: 62, borderRadius: 31, backgroundColor: "#fff", borderWidth: 1, borderColor: "#e0e3e7", alignItems: "center", justifyContent: "center" },
  categoryIconActive: { borderColor: BLUE, borderWidth: 2, backgroundColor: "#eef4fb" },
  categoryImage: { width: 34, height: 34 },
  categoryText: { color: "#4a5563", fontSize: 11, textAlign: "center", lineHeight: 14 },
  categoryTextActive: { color: BLUE, fontWeight: "700" },
  listingHeading: { marginTop: 18, marginBottom: 13 },
  resultCount: { color: "#8993a1", fontSize: 12 },
  listingRow: { gap: 11, marginBottom: 11 },
  listingCard: { flex: 1, minWidth: 0, backgroundColor: "#fff", borderWidth: 1, borderColor: "#e2e6eb", borderRadius: 9, overflow: "hidden" },
  listingImage: { width: "100%", height: 128, backgroundColor: "#f1f3f5" },
  noImage: { alignItems: "center", justifyContent: "center", gap: 5 },
  noImageText: { color: "#8993a1", fontSize: 10 },
  listingInfo: { paddingHorizontal: 10, paddingVertical: 9, gap: 5 },
  listingTitle: { minHeight: 36, color: "#252d38", fontSize: 13, fontWeight: "600", lineHeight: 18 },
  listingPrice: { color: RED, fontSize: 15, fontWeight: "800" },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  locationText: { flex: 1, color: "#788392", fontSize: 11 },
  stateBox: { minHeight: 170, alignItems: "center", justifyContent: "center", gap: 10, padding: 18 },
  stateText: { color: "#788392", fontSize: 14, textAlign: "center" },
  errorText: { color: "#b42318", fontSize: 13, textAlign: "center" },
  retryButton: { paddingHorizontal: 16, paddingVertical: 9, backgroundColor: BLUE, borderRadius: 7 },
  retryText: { color: "#fff", fontWeight: "700", fontSize: 13 }
});