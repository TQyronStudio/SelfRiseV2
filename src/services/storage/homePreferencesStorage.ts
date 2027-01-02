import AsyncStorage from '@react-native-async-storage/async-storage';
import { HIDDEN_FOR_NEWCOMERS, HomeScreenPreferences, defaultHomePreferences } from '../../types/homeCustomization';
import { mergeHomeComponents } from '../../utils/homeComponents';
import { TUTORIAL_STORAGE_KEYS } from '../../constants/tutorialStorageKeys';
import { introAhead } from '../startup/consentTiming';

class HomePreferencesStorage {
  private readonly STORAGE_KEY = '@home_preferences';

  async getPreferences(): Promise<HomeScreenPreferences> {
    try {
      const stored = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const preferences = JSON.parse(stored);
        // Section list from the app, visibility from the user, order from the
        // user only if they reordered — see mergeHomeComponents.
        const mergedComponents = mergeHomeComponents(
          defaultHomePreferences.components,
          preferences.components,
          preferences.hasCustomOrder === true
        );
        
        return {
          ...defaultHomePreferences,
          ...preferences,
          components: mergedComponents,
        };
      }
      // The very first launch: written down, or after the intro nobody would know any more
      // who is new. Everybody else without a stored layout keeps Home as it is.
      // Nor is the one new who plays the intro again from Settings.
      const again = (await AsyncStorage.getItem(TUTORIAL_STORAGE_KEYS.RESTARTED)) === 'true';
      if (!again && (await introAhead())) {
        const calm = {
          ...defaultHomePreferences,
          components: defaultHomePreferences.components.map(component => ({
            ...component,
            visible: component.visible && !HIDDEN_FOR_NEWCOMERS.includes(component.id),
          })),
        };
        await this.savePreferences(calm);
        return calm;
      }
      return defaultHomePreferences;
    } catch (error) {
      console.error('Failed to load home preferences:', error);
      return defaultHomePreferences;
    }
  }

  async savePreferences(preferences: HomeScreenPreferences): Promise<void> {
    try {
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(preferences));
    } catch (error) {
      console.error('Failed to save home preferences:', error);
      throw new Error('Failed to save preferences');
    }
  }

  async resetToDefaults(): Promise<HomeScreenPreferences> {
    try {
      await AsyncStorage.removeItem(this.STORAGE_KEY);
      return defaultHomePreferences;
    } catch (error) {
      console.error('Failed to reset home preferences:', error);
      throw new Error('Failed to reset preferences');
    }
  }

  async toggleComponentVisibility(componentId: string): Promise<HomeScreenPreferences> {
    const preferences = await this.getPreferences();
    const updatedComponents = preferences.components.map(component => 
      component.id === componentId 
        ? { ...component, visible: !component.visible }
        : component
    );
    
    const updatedPreferences = {
      ...preferences,
      components: updatedComponents,
    };
    
    await this.savePreferences(updatedPreferences);
    return updatedPreferences;
  }

  async reorderComponents(componentIds: string[]): Promise<HomeScreenPreferences> {
    const preferences = await this.getPreferences();
    const reorderedComponents = componentIds.map((id, index) => {
      const component = preferences.components.find(c => c.id === id);
      return component ? { ...component, order: index + 1 } : null;
    }).filter(Boolean) as any[];
    
    const updatedPreferences = {
      ...preferences,
      components: reorderedComponents,
      hasCustomOrder: true,
    };
    
    await this.savePreferences(updatedPreferences);
    return updatedPreferences;
  }

  async updateQuickActionsPreferences(quickActions: HomeScreenPreferences['quickActions']): Promise<HomeScreenPreferences> {
    const preferences = await this.getPreferences();
    const updatedPreferences = {
      ...preferences,
      quickActions,
    };
    
    await this.savePreferences(updatedPreferences);
    return updatedPreferences;
  }

  async updateThemePreferences(theme: HomeScreenPreferences['theme']): Promise<HomeScreenPreferences> {
    const preferences = await this.getPreferences();
    const updatedPreferences = {
      ...preferences,
      theme,
    };
    
    await this.savePreferences(updatedPreferences);
    return updatedPreferences;
  }
}

export const homePreferencesStorage = new HomePreferencesStorage();