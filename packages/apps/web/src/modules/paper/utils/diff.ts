export interface Piece{
    text: string;
    isChanged: boolean;
}

interface WordDiff{
    removed: Piece[];
    added: Piece[];
}

const SPACE = /^\s+$/;
const MAX_CELLS = 400_000;

const tokensOf = (text: string): string[] => text.split(/(\s+)/).filter((token) => token !== '');

const joined = (pieces: Piece[]): Piece[] => pieces.map((piece, index) => {
    if(!SPACE.test(piece.text)) return piece;
    const isBetween = (pieces[index - 1]?.isChanged ?? false) && (pieces[index + 1]?.isChanged ?? false);

    return { text: piece.text, isChanged: isBetween };
});

export const diffWords = (before: string, after: string): WordDiff => {
    const left = tokensOf(before);
    const right = tokensOf(after);
    if(left.length * right.length > MAX_CELLS){
        return { removed: [{ text: before, isChanged: true }], added: [{ text: after, isChanged: true }] };
    }
    const table = Array.from({ length: left.length + 1 }, () => new Uint32Array(right.length + 1));
    for(let row = left.length - 1; row >= 0; row--){
        for(let column = right.length - 1; column >= 0; column--){
            table[row][column] = left[row] === right[column] ? table[row + 1][column + 1] + 1 : Math.max(table[row + 1][column], table[row][column + 1]);
        }
    }
    const removed: Piece[] = [];
    const added: Piece[] = [];
    let row = 0;
    let column = 0;
    while(row < left.length || column < right.length){
        if(row < left.length && column < right.length && left[row] === right[column]){
            removed.push({ text: left[row], isChanged: false });
            added.push({ text: right[column], isChanged: false });
            row++;
            column++;
        }else if(column >= right.length || (row < left.length && table[row + 1][column] >= table[row][column + 1])){
            removed.push({ text: left[row], isChanged: true });
            row++;
        }else{
            added.push({ text: right[column], isChanged: true });
            column++;
        }
    }

    return { removed: joined(removed), added: joined(added) };
};
