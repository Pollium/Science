export const parsed = <T>(parse: (text: string) => T | null, text: string): T | null => {
    try{
        return parse(text);
    }catch{
        return null;
    }
};
