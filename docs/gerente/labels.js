/* QR Code encoder copyright (c) 2009 Kazuhiko Arase.
 * Copyright notices in the original modules are retained.
 * Licensed under the MIT License.
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */
(function () {
"use strict";
const factories = {
'QR8bitByte': function(module, exports, require) {
var QRMode = require('./QRMode');

function QR8bitByte(data) {
	this.mode = QRMode.MODE_8BIT_BYTE;
	this.data = data;
}

QR8bitByte.prototype = {

	getLength : function() {
		return this.data.length;
	},
	
	write : function(buffer) {
		for (var i = 0; i < this.data.length; i++) {
			// not JIS ...
			buffer.put(this.data.charCodeAt(i), 8);
		}
	}
};

module.exports = QR8bitByte;

},
'QRBitBuffer': function(module, exports, require) {
function QRBitBuffer() {
	this.buffer = [];
	this.length = 0;
}

QRBitBuffer.prototype = {

	get : function(index) {
		var bufIndex = Math.floor(index / 8);
		return ( (this.buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
	},
	
	put : function(num, length) {
		for (var i = 0; i < length; i++) {
			this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
		}
	},
	
	getLengthInBits : function() {
		return this.length;
	},
	
	putBit : function(bit) {
	
		var bufIndex = Math.floor(this.length / 8);
		if (this.buffer.length <= bufIndex) {
			this.buffer.push(0);
		}
	
		if (bit) {
			this.buffer[bufIndex] |= (0x80 >>> (this.length % 8) );
		}
	
		this.length++;
	}
};

module.exports = QRBitBuffer;

},
'QRErrorCorrectLevel': function(module, exports, require) {
module.exports = {
	L : 1,
	M : 0,
	Q : 3,
	H : 2
};


},
'QRMaskPattern': function(module, exports, require) {
module.exports = {
	PATTERN000 : 0,
	PATTERN001 : 1,
	PATTERN010 : 2,
	PATTERN011 : 3,
	PATTERN100 : 4,
	PATTERN101 : 5,
	PATTERN110 : 6,
	PATTERN111 : 7
};

},
'QRMath': function(module, exports, require) {
var QRMath = {

	glog : function(n) {
	
		if (n < 1) {
			throw new Error("glog(" + n + ")");
		}
		
		return QRMath.LOG_TABLE[n];
	},
	
	gexp : function(n) {
	
		while (n < 0) {
			n += 255;
		}
	
		while (n >= 256) {
			n -= 255;
		}
	
		return QRMath.EXP_TABLE[n];
	},
	
	EXP_TABLE : new Array(256),
	
	LOG_TABLE : new Array(256)

};
	
for (var i = 0; i < 8; i++) {
	QRMath.EXP_TABLE[i] = 1 << i;
}
for (var i = 8; i < 256; i++) {
	QRMath.EXP_TABLE[i] = QRMath.EXP_TABLE[i - 4]
		^ QRMath.EXP_TABLE[i - 5]
		^ QRMath.EXP_TABLE[i - 6]
		^ QRMath.EXP_TABLE[i - 8];
}
for (var i = 0; i < 255; i++) {
	QRMath.LOG_TABLE[QRMath.EXP_TABLE[i] ] = i;
}

module.exports = QRMath;

},
'QRMode': function(module, exports, require) {
module.exports = {
    MODE_NUMBER :       1 << 0,
    MODE_ALPHA_NUM :    1 << 1,
    MODE_8BIT_BYTE :    1 << 2,
    MODE_KANJI :        1 << 3
};

},
'QRPolynomial': function(module, exports, require) {
var QRMath = require('./QRMath');

function QRPolynomial(num, shift) {
	if (num.length === undefined) {
		throw new Error(num.length + "/" + shift);
	}

	var offset = 0;

	while (offset < num.length && num[offset] === 0) {
		offset++;
	}

	this.num = new Array(num.length - offset + shift);
	for (var i = 0; i < num.length - offset; i++) {
		this.num[i] = num[i + offset];
	}
}

QRPolynomial.prototype = {

	get : function(index) {
		return this.num[index];
	},
	
	getLength : function() {
		return this.num.length;
	},
	
	multiply : function(e) {
	
		var num = new Array(this.getLength() + e.getLength() - 1);
	
		for (var i = 0; i < this.getLength(); i++) {
			for (var j = 0; j < e.getLength(); j++) {
				num[i + j] ^= QRMath.gexp(QRMath.glog(this.get(i) ) + QRMath.glog(e.get(j) ) );
			}
		}
	
		return new QRPolynomial(num, 0);
	},
	
	mod : function(e) {
	
		if (this.getLength() - e.getLength() < 0) {
			return this;
		}
	
		var ratio = QRMath.glog(this.get(0) ) - QRMath.glog(e.get(0) );
	
		var num = new Array(this.getLength() );
		
		for (var i = 0; i < this.getLength(); i++) {
			num[i] = this.get(i);
		}
		
		for (var x = 0; x < e.getLength(); x++) {
			num[x] ^= QRMath.gexp(QRMath.glog(e.get(x) ) + ratio);
		}
	
		// recursive call
		return new QRPolynomial(num, 0).mod(e);
	}
};

module.exports = QRPolynomial;

},
'QRRSBlock': function(module, exports, require) {
var QRErrorCorrectLevel = require('./QRErrorCorrectLevel');

function QRRSBlock(totalCount, dataCount) {
	this.totalCount = totalCount;
	this.dataCount  = dataCount;
}

QRRSBlock.RS_BLOCK_TABLE = [

	// L
	// M
	// Q
	// H

	// 1
	[1, 26, 19],
	[1, 26, 16],
	[1, 26, 13],
	[1, 26, 9],
	
	// 2
	[1, 44, 34],
	[1, 44, 28],
	[1, 44, 22],
	[1, 44, 16],

	// 3
	[1, 70, 55],
	[1, 70, 44],
	[2, 35, 17],
	[2, 35, 13],

	// 4		
	[1, 100, 80],
	[2, 50, 32],
	[2, 50, 24],
	[4, 25, 9],
	
	// 5
	[1, 134, 108],
	[2, 67, 43],
	[2, 33, 15, 2, 34, 16],
	[2, 33, 11, 2, 34, 12],
	
	// 6
	[2, 86, 68],
	[4, 43, 27],
	[4, 43, 19],
	[4, 43, 15],
	
	// 7		
	[2, 98, 78],
	[4, 49, 31],
	[2, 32, 14, 4, 33, 15],
	[4, 39, 13, 1, 40, 14],
	
	// 8
	[2, 121, 97],
	[2, 60, 38, 2, 61, 39],
	[4, 40, 18, 2, 41, 19],
	[4, 40, 14, 2, 41, 15],
	
	// 9
	[2, 146, 116],
	[3, 58, 36, 2, 59, 37],
	[4, 36, 16, 4, 37, 17],
	[4, 36, 12, 4, 37, 13],
	
	// 10		
	[2, 86, 68, 2, 87, 69],
	[4, 69, 43, 1, 70, 44],
	[6, 43, 19, 2, 44, 20],
	[6, 43, 15, 2, 44, 16],

	// 11
	[4, 101, 81],
	[1, 80, 50, 4, 81, 51],
	[4, 50, 22, 4, 51, 23],
	[3, 36, 12, 8, 37, 13],

	// 12
	[2, 116, 92, 2, 117, 93],
	[6, 58, 36, 2, 59, 37],
	[4, 46, 20, 6, 47, 21],
	[7, 42, 14, 4, 43, 15],

	// 13
	[4, 133, 107],
	[8, 59, 37, 1, 60, 38],
	[8, 44, 20, 4, 45, 21],
	[12, 33, 11, 4, 34, 12],

	// 14
	[3, 145, 115, 1, 146, 116],
	[4, 64, 40, 5, 65, 41],
	[11, 36, 16, 5, 37, 17],
	[11, 36, 12, 5, 37, 13],

	// 15
	[5, 109, 87, 1, 110, 88],
	[5, 65, 41, 5, 66, 42],
	[5, 54, 24, 7, 55, 25],
	[11, 36, 12],

	// 16
	[5, 122, 98, 1, 123, 99],
	[7, 73, 45, 3, 74, 46],
	[15, 43, 19, 2, 44, 20],
	[3, 45, 15, 13, 46, 16],

	// 17
	[1, 135, 107, 5, 136, 108],
	[10, 74, 46, 1, 75, 47],
	[1, 50, 22, 15, 51, 23],
	[2, 42, 14, 17, 43, 15],

	// 18
	[5, 150, 120, 1, 151, 121],
	[9, 69, 43, 4, 70, 44],
	[17, 50, 22, 1, 51, 23],
	[2, 42, 14, 19, 43, 15],

	// 19
	[3, 141, 113, 4, 142, 114],
	[3, 70, 44, 11, 71, 45],
	[17, 47, 21, 4, 48, 22],
	[9, 39, 13, 16, 40, 14],

	// 20
	[3, 135, 107, 5, 136, 108],
	[3, 67, 41, 13, 68, 42],
	[15, 54, 24, 5, 55, 25],
	[15, 43, 15, 10, 44, 16],

	// 21
	[4, 144, 116, 4, 145, 117],
	[17, 68, 42],
	[17, 50, 22, 6, 51, 23],
	[19, 46, 16, 6, 47, 17],

	// 22
	[2, 139, 111, 7, 140, 112],
	[17, 74, 46],
	[7, 54, 24, 16, 55, 25],
	[34, 37, 13],

	// 23
	[4, 151, 121, 5, 152, 122],
	[4, 75, 47, 14, 76, 48],
	[11, 54, 24, 14, 55, 25],
	[16, 45, 15, 14, 46, 16],

	// 24
	[6, 147, 117, 4, 148, 118],
	[6, 73, 45, 14, 74, 46],
	[11, 54, 24, 16, 55, 25],
	[30, 46, 16, 2, 47, 17],

	// 25
	[8, 132, 106, 4, 133, 107],
	[8, 75, 47, 13, 76, 48],
	[7, 54, 24, 22, 55, 25],
	[22, 45, 15, 13, 46, 16],

	// 26
	[10, 142, 114, 2, 143, 115],
	[19, 74, 46, 4, 75, 47],
	[28, 50, 22, 6, 51, 23],
	[33, 46, 16, 4, 47, 17],

	// 27
	[8, 152, 122, 4, 153, 123],
	[22, 73, 45, 3, 74, 46],
	[8, 53, 23, 26, 54, 24],
	[12, 45, 15, 28, 46, 16],

	// 28
	[3, 147, 117, 10, 148, 118],
	[3, 73, 45, 23, 74, 46],
	[4, 54, 24, 31, 55, 25],
	[11, 45, 15, 31, 46, 16],

	// 29
	[7, 146, 116, 7, 147, 117],
	[21, 73, 45, 7, 74, 46],
	[1, 53, 23, 37, 54, 24],
	[19, 45, 15, 26, 46, 16],

	// 30
	[5, 145, 115, 10, 146, 116],
	[19, 75, 47, 10, 76, 48],
	[15, 54, 24, 25, 55, 25],
	[23, 45, 15, 25, 46, 16],

	// 31
	[13, 145, 115, 3, 146, 116],
	[2, 74, 46, 29, 75, 47],
	[42, 54, 24, 1, 55, 25],
	[23, 45, 15, 28, 46, 16],

	// 32
	[17, 145, 115],
	[10, 74, 46, 23, 75, 47],
	[10, 54, 24, 35, 55, 25],
	[19, 45, 15, 35, 46, 16],

	// 33
	[17, 145, 115, 1, 146, 116],
	[14, 74, 46, 21, 75, 47],
	[29, 54, 24, 19, 55, 25],
	[11, 45, 15, 46, 46, 16],

	// 34
	[13, 145, 115, 6, 146, 116],
	[14, 74, 46, 23, 75, 47],
	[44, 54, 24, 7, 55, 25],
	[59, 46, 16, 1, 47, 17],

	// 35
	[12, 151, 121, 7, 152, 122],
	[12, 75, 47, 26, 76, 48],
	[39, 54, 24, 14, 55, 25],
	[22, 45, 15, 41, 46, 16],

	// 36
	[6, 151, 121, 14, 152, 122],
	[6, 75, 47, 34, 76, 48],
	[46, 54, 24, 10, 55, 25],
	[2, 45, 15, 64, 46, 16],

	// 37
	[17, 152, 122, 4, 153, 123],
	[29, 74, 46, 14, 75, 47],
	[49, 54, 24, 10, 55, 25],
	[24, 45, 15, 46, 46, 16],

	// 38
	[4, 152, 122, 18, 153, 123],
	[13, 74, 46, 32, 75, 47],
	[48, 54, 24, 14, 55, 25],
	[42, 45, 15, 32, 46, 16],

	// 39
	[20, 147, 117, 4, 148, 118],
	[40, 75, 47, 7, 76, 48],
	[43, 54, 24, 22, 55, 25],
	[10, 45, 15, 67, 46, 16],

	// 40
	[19, 148, 118, 6, 149, 119],
	[18, 75, 47, 31, 76, 48],
	[34, 54, 24, 34, 55, 25],
	[20, 45, 15, 61, 46, 16]
];

QRRSBlock.getRSBlocks = function(typeNumber, errorCorrectLevel) {
	
	var rsBlock = QRRSBlock.getRsBlockTable(typeNumber, errorCorrectLevel);
	
	if (rsBlock === undefined) {
		throw new Error("bad rs block @ typeNumber:" + typeNumber + "/errorCorrectLevel:" + errorCorrectLevel);
	}

	var length = rsBlock.length / 3;
	
	var list = [];
	
	for (var i = 0; i < length; i++) {

		var count = rsBlock[i * 3 + 0];
		var totalCount = rsBlock[i * 3 + 1];
		var dataCount  = rsBlock[i * 3 + 2];

		for (var j = 0; j < count; j++) {
			list.push(new QRRSBlock(totalCount, dataCount) );	
		}
	}
	
	return list;
};

QRRSBlock.getRsBlockTable = function(typeNumber, errorCorrectLevel) {

	switch(errorCorrectLevel) {
	case QRErrorCorrectLevel.L :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
	case QRErrorCorrectLevel.M :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
	case QRErrorCorrectLevel.Q :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
	case QRErrorCorrectLevel.H :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
	default :
		return undefined;
	}
};

module.exports = QRRSBlock;

},
'QRUtil': function(module, exports, require) {
var QRMode = require('./QRMode');
var QRPolynomial = require('./QRPolynomial');
var QRMath = require('./QRMath');
var QRMaskPattern = require('./QRMaskPattern');

var QRUtil = {

    PATTERN_POSITION_TABLE : [
        [],
        [6, 18],
        [6, 22],
        [6, 26],
        [6, 30],
        [6, 34],
        [6, 22, 38],
        [6, 24, 42],
        [6, 26, 46],
        [6, 28, 50],
        [6, 30, 54],        
        [6, 32, 58],
        [6, 34, 62],
        [6, 26, 46, 66],
        [6, 26, 48, 70],
        [6, 26, 50, 74],
        [6, 30, 54, 78],
        [6, 30, 56, 82],
        [6, 30, 58, 86],
        [6, 34, 62, 90],
        [6, 28, 50, 72, 94],
        [6, 26, 50, 74, 98],
        [6, 30, 54, 78, 102],
        [6, 28, 54, 80, 106],
        [6, 32, 58, 84, 110],
        [6, 30, 58, 86, 114],
        [6, 34, 62, 90, 118],
        [6, 26, 50, 74, 98, 122],
        [6, 30, 54, 78, 102, 126],
        [6, 26, 52, 78, 104, 130],
        [6, 30, 56, 82, 108, 134],
        [6, 34, 60, 86, 112, 138],
        [6, 30, 58, 86, 114, 142],
        [6, 34, 62, 90, 118, 146],
        [6, 30, 54, 78, 102, 126, 150],
        [6, 24, 50, 76, 102, 128, 154],
        [6, 28, 54, 80, 106, 132, 158],
        [6, 32, 58, 84, 110, 136, 162],
        [6, 26, 54, 82, 110, 138, 166],
        [6, 30, 58, 86, 114, 142, 170]
    ],

    G15 : (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0),
    G18 : (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0),
    G15_MASK : (1 << 14) | (1 << 12) | (1 << 10)    | (1 << 4) | (1 << 1),

    getBCHTypeInfo : function(data) {
        var d = data << 10;
        while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) >= 0) {
            d ^= (QRUtil.G15 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) ) );    
        }
        return ( (data << 10) | d) ^ QRUtil.G15_MASK;
    },

    getBCHTypeNumber : function(data) {
        var d = data << 12;
        while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) >= 0) {
            d ^= (QRUtil.G18 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) ) );    
        }
        return (data << 12) | d;
    },

    getBCHDigit : function(data) {

        var digit = 0;

        while (data !== 0) {
            digit++;
            data >>>= 1;
        }

        return digit;
    },

    getPatternPosition : function(typeNumber) {
        return QRUtil.PATTERN_POSITION_TABLE[typeNumber - 1];
    },

    getMask : function(maskPattern, i, j) {
        
        switch (maskPattern) {
            
        case QRMaskPattern.PATTERN000 : return (i + j) % 2 === 0;
        case QRMaskPattern.PATTERN001 : return i % 2 === 0;
        case QRMaskPattern.PATTERN010 : return j % 3 === 0;
        case QRMaskPattern.PATTERN011 : return (i + j) % 3 === 0;
        case QRMaskPattern.PATTERN100 : return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 === 0;
        case QRMaskPattern.PATTERN101 : return (i * j) % 2 + (i * j) % 3 === 0;
        case QRMaskPattern.PATTERN110 : return ( (i * j) % 2 + (i * j) % 3) % 2 === 0;
        case QRMaskPattern.PATTERN111 : return ( (i * j) % 3 + (i + j) % 2) % 2 === 0;

        default :
            throw new Error("bad maskPattern:" + maskPattern);
        }
    },

    getErrorCorrectPolynomial : function(errorCorrectLength) {

        var a = new QRPolynomial([1], 0);

        for (var i = 0; i < errorCorrectLength; i++) {
            a = a.multiply(new QRPolynomial([1, QRMath.gexp(i)], 0) );
        }

        return a;
    },

    getLengthInBits : function(mode, type) {

        if (1 <= type && type < 10) {

            // 1 - 9

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 10;
            case QRMode.MODE_ALPHA_NUM  : return 9;
            case QRMode.MODE_8BIT_BYTE  : return 8;
            case QRMode.MODE_KANJI      : return 8;
            default :
                throw new Error("mode:" + mode);
            }

        } else if (type < 27) {

            // 10 - 26

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 12;
            case QRMode.MODE_ALPHA_NUM  : return 11;
            case QRMode.MODE_8BIT_BYTE  : return 16;
            case QRMode.MODE_KANJI      : return 10;
            default :
                throw new Error("mode:" + mode);
            }

        } else if (type < 41) {

            // 27 - 40

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 14;
            case QRMode.MODE_ALPHA_NUM  : return 13;
            case QRMode.MODE_8BIT_BYTE  : return 16;
            case QRMode.MODE_KANJI      : return 12;
            default :
                throw new Error("mode:" + mode);
            }

        } else {
            throw new Error("type:" + type);
        }
    },

    getLostPoint : function(qrCode) {
        
        var moduleCount = qrCode.getModuleCount();
        var lostPoint = 0;
        var row = 0; 
        var col = 0;

        
        // LEVEL1
        
        for (row = 0; row < moduleCount; row++) {

            for (col = 0; col < moduleCount; col++) {

                var sameCount = 0;
                var dark = qrCode.isDark(row, col);

                for (var r = -1; r <= 1; r++) {

                    if (row + r < 0 || moduleCount <= row + r) {
                        continue;
                    }

                    for (var c = -1; c <= 1; c++) {

                        if (col + c < 0 || moduleCount <= col + c) {
                            continue;
                        }

                        if (r === 0 && c === 0) {
                            continue;
                        }

                        if (dark === qrCode.isDark(row + r, col + c) ) {
                            sameCount++;
                        }
                    }
                }

                if (sameCount > 5) {
                    lostPoint += (3 + sameCount - 5);
                }
            }
        }

        // LEVEL2

        for (row = 0; row < moduleCount - 1; row++) {
            for (col = 0; col < moduleCount - 1; col++) {
                var count = 0;
                if (qrCode.isDark(row,     col    ) ) count++;
                if (qrCode.isDark(row + 1, col    ) ) count++;
                if (qrCode.isDark(row,     col + 1) ) count++;
                if (qrCode.isDark(row + 1, col + 1) ) count++;
                if (count === 0 || count === 4) {
                    lostPoint += 3;
                }
            }
        }

        // LEVEL3

        for (row = 0; row < moduleCount; row++) {
            for (col = 0; col < moduleCount - 6; col++) {
                if (qrCode.isDark(row, col) && 
                        !qrCode.isDark(row, col + 1) && 
                         qrCode.isDark(row, col + 2) && 
                         qrCode.isDark(row, col + 3) && 
                         qrCode.isDark(row, col + 4) && 
                        !qrCode.isDark(row, col + 5) && 
                         qrCode.isDark(row, col + 6) ) {
                    lostPoint += 40;
                }
            }
        }

        for (col = 0; col < moduleCount; col++) {
            for (row = 0; row < moduleCount - 6; row++) {
                if (qrCode.isDark(row, col) &&
                        !qrCode.isDark(row + 1, col) &&
                         qrCode.isDark(row + 2, col) &&
                         qrCode.isDark(row + 3, col) &&
                         qrCode.isDark(row + 4, col) &&
                        !qrCode.isDark(row + 5, col) &&
                         qrCode.isDark(row + 6, col) ) {
                    lostPoint += 40;
                }
            }
        }

        // LEVEL4
        
        var darkCount = 0;

        for (col = 0; col < moduleCount; col++) {
            for (row = 0; row < moduleCount; row++) {
                if (qrCode.isDark(row, col) ) {
                    darkCount++;
                }
            }
        }
        
        var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
        lostPoint += ratio * 10;

        return lostPoint;       
    }

};

module.exports = QRUtil;

},
'index': function(module, exports, require) {
//---------------------------------------------------------------------
// QRCode for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//   http://www.opensource.org/licenses/mit-license.php
//
// The word "QR Code" is registered trademark of 
// DENSO WAVE INCORPORATED
//   http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------
// Modified to work in node for this project (and some refactoring)
//---------------------------------------------------------------------

var QR8bitByte = require('./QR8bitByte');
var QRUtil = require('./QRUtil');
var QRPolynomial = require('./QRPolynomial');
var QRRSBlock = require('./QRRSBlock');
var QRBitBuffer = require('./QRBitBuffer');

function QRCode(typeNumber, errorCorrectLevel) {
	this.typeNumber = typeNumber;
	this.errorCorrectLevel = errorCorrectLevel;
	this.modules = null;
	this.moduleCount = 0;
	this.dataCache = null;
	this.dataList = [];
}

QRCode.prototype = {
	
	addData : function(data) {
		var newData = new QR8bitByte(data);
		this.dataList.push(newData);
		this.dataCache = null;
	},
	
	isDark : function(row, col) {
		if (row < 0 || this.moduleCount <= row || col < 0 || this.moduleCount <= col) {
			throw new Error(row + "," + col);
		}
		return this.modules[row][col];
	},

	getModuleCount : function() {
		return this.moduleCount;
	},
	
	make : function() {
		// Calculate automatically typeNumber if provided is < 1
		if (this.typeNumber < 1 ){
			var typeNumber = 1;
			for (typeNumber = 1; typeNumber < 40; typeNumber++) {
				var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, this.errorCorrectLevel);

				var buffer = new QRBitBuffer();
				var totalDataCount = 0;
				for (var i = 0; i < rsBlocks.length; i++) {
					totalDataCount += rsBlocks[i].dataCount;
				}

				for (var x = 0; x < this.dataList.length; x++) {
					var data = this.dataList[x];
					buffer.put(data.mode, 4);
					buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
					data.write(buffer);
				}
				if (buffer.getLengthInBits() <= totalDataCount * 8)
					break;
			}
			this.typeNumber = typeNumber;
		}
		this.makeImpl(false, this.getBestMaskPattern() );
	},
	
	makeImpl : function(test, maskPattern) {
		
		this.moduleCount = this.typeNumber * 4 + 17;
		this.modules = new Array(this.moduleCount);
		
		for (var row = 0; row < this.moduleCount; row++) {
			
			this.modules[row] = new Array(this.moduleCount);
			
			for (var col = 0; col < this.moduleCount; col++) {
				this.modules[row][col] = null;//(col + row) % 3;
			}
		}
	
		this.setupPositionProbePattern(0, 0);
		this.setupPositionProbePattern(this.moduleCount - 7, 0);
		this.setupPositionProbePattern(0, this.moduleCount - 7);
		this.setupPositionAdjustPattern();
		this.setupTimingPattern();
		this.setupTypeInfo(test, maskPattern);
		
		if (this.typeNumber >= 7) {
			this.setupTypeNumber(test);
		}
	
		if (this.dataCache === null) {
			this.dataCache = QRCode.createData(this.typeNumber, this.errorCorrectLevel, this.dataList);
		}
	
		this.mapData(this.dataCache, maskPattern);
	},

	setupPositionProbePattern : function(row, col)  {
		
		for (var r = -1; r <= 7; r++) {
			
			if (row + r <= -1 || this.moduleCount <= row + r) continue;
			
			for (var c = -1; c <= 7; c++) {
				
				if (col + c <= -1 || this.moduleCount <= col + c) continue;
				
				if ( (0 <= r && r <= 6 && (c === 0 || c === 6) ) || 
                     (0 <= c && c <= 6 && (r === 0 || r === 6) ) || 
                     (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
					this.modules[row + r][col + c] = true;
				} else {
					this.modules[row + r][col + c] = false;
				}
			}		
		}		
	},
	
	getBestMaskPattern : function() {
	
		var minLostPoint = 0;
		var pattern = 0;
	
		for (var i = 0; i < 8; i++) {
			
			this.makeImpl(true, i);
	
			var lostPoint = QRUtil.getLostPoint(this);
	
			if (i === 0 || minLostPoint >  lostPoint) {
				minLostPoint = lostPoint;
				pattern = i;
			}
		}
	
		return pattern;
	},
	
	createMovieClip : function(target_mc, instance_name, depth) {
	
		var qr_mc = target_mc.createEmptyMovieClip(instance_name, depth);
		var cs = 1;
	
		this.make();

		for (var row = 0; row < this.modules.length; row++) {
			
			var y = row * cs;
			
			for (var col = 0; col < this.modules[row].length; col++) {
	
				var x = col * cs;
				var dark = this.modules[row][col];
			
				if (dark) {
					qr_mc.beginFill(0, 100);
					qr_mc.moveTo(x, y);
					qr_mc.lineTo(x + cs, y);
					qr_mc.lineTo(x + cs, y + cs);
					qr_mc.lineTo(x, y + cs);
					qr_mc.endFill();
				}
			}
		}
		
		return qr_mc;
	},

	setupTimingPattern : function() {
		
		for (var r = 8; r < this.moduleCount - 8; r++) {
			if (this.modules[r][6] !== null) {
				continue;
			}
			this.modules[r][6] = (r % 2 === 0);
		}
	
		for (var c = 8; c < this.moduleCount - 8; c++) {
			if (this.modules[6][c] !== null) {
				continue;
			}
			this.modules[6][c] = (c % 2 === 0);
		}
	},
	
	setupPositionAdjustPattern : function() {
	
		var pos = QRUtil.getPatternPosition(this.typeNumber);
		
		for (var i = 0; i < pos.length; i++) {
		
			for (var j = 0; j < pos.length; j++) {
			
				var row = pos[i];
				var col = pos[j];
				
				if (this.modules[row][col] !== null) {
					continue;
				}
				
				for (var r = -2; r <= 2; r++) {
				
					for (var c = -2; c <= 2; c++) {
					
						if (Math.abs(r) === 2 || 
                            Math.abs(c) === 2 ||
                            (r === 0 && c === 0) ) {
							this.modules[row + r][col + c] = true;
						} else {
							this.modules[row + r][col + c] = false;
						}
					}
				}
			}
		}
	},
	
	setupTypeNumber : function(test) {
	
		var bits = QRUtil.getBCHTypeNumber(this.typeNumber);
        var mod;
	
		for (var i = 0; i < 18; i++) {
			mod = (!test && ( (bits >> i) & 1) === 1);
			this.modules[Math.floor(i / 3)][i % 3 + this.moduleCount - 8 - 3] = mod;
		}
	
		for (var x = 0; x < 18; x++) {
			mod = (!test && ( (bits >> x) & 1) === 1);
			this.modules[x % 3 + this.moduleCount - 8 - 3][Math.floor(x / 3)] = mod;
		}
	},
	
	setupTypeInfo : function(test, maskPattern) {
	
		var data = (this.errorCorrectLevel << 3) | maskPattern;
		var bits = QRUtil.getBCHTypeInfo(data);
        var mod;
	
		// vertical		
		for (var v = 0; v < 15; v++) {
	
			mod = (!test && ( (bits >> v) & 1) === 1);
	
			if (v < 6) {
				this.modules[v][8] = mod;
			} else if (v < 8) {
				this.modules[v + 1][8] = mod;
			} else {
				this.modules[this.moduleCount - 15 + v][8] = mod;
			}
		}
	
		// horizontal
		for (var h = 0; h < 15; h++) {
	
			mod = (!test && ( (bits >> h) & 1) === 1);
			
			if (h < 8) {
				this.modules[8][this.moduleCount - h - 1] = mod;
			} else if (h < 9) {
				this.modules[8][15 - h - 1 + 1] = mod;
			} else {
				this.modules[8][15 - h - 1] = mod;
			}
		}
	
		// fixed module
		this.modules[this.moduleCount - 8][8] = (!test);
	
	},
	
	mapData : function(data, maskPattern) {
		
		var inc = -1;
		var row = this.moduleCount - 1;
		var bitIndex = 7;
		var byteIndex = 0;
		
		for (var col = this.moduleCount - 1; col > 0; col -= 2) {
	
			if (col === 6) col--;
	
			while (true) {
	
				for (var c = 0; c < 2; c++) {
					
					if (this.modules[row][col - c] === null) {
						
						var dark = false;
	
						if (byteIndex < data.length) {
							dark = ( ( (data[byteIndex] >>> bitIndex) & 1) === 1);
						}
	
						var mask = QRUtil.getMask(maskPattern, row, col - c);
	
						if (mask) {
							dark = !dark;
						}
						
						this.modules[row][col - c] = dark;
						bitIndex--;
	
						if (bitIndex === -1) {
							byteIndex++;
							bitIndex = 7;
						}
					}
				}
								
				row += inc;
	
				if (row < 0 || this.moduleCount <= row) {
					row -= inc;
					inc = -inc;
					break;
				}
			}
		}
		
	}

};

QRCode.PAD0 = 0xEC;
QRCode.PAD1 = 0x11;

QRCode.createData = function(typeNumber, errorCorrectLevel, dataList) {
	
	var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectLevel);
	
	var buffer = new QRBitBuffer();
	
	for (var i = 0; i < dataList.length; i++) {
		var data = dataList[i];
		buffer.put(data.mode, 4);
		buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
		data.write(buffer);
	}

	// calc num max data.
	var totalDataCount = 0;
	for (var x = 0; x < rsBlocks.length; x++) {
		totalDataCount += rsBlocks[x].dataCount;
	}

	if (buffer.getLengthInBits() > totalDataCount * 8) {
		throw new Error("code length overflow. (" + 
            buffer.getLengthInBits() + 
            ">" +  
            totalDataCount * 8 + 
            ")");
	}

	// end code
	if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
		buffer.put(0, 4);
	}

	// padding
	while (buffer.getLengthInBits() % 8 !== 0) {
		buffer.putBit(false);
	}

	// padding
	while (true) {
		
		if (buffer.getLengthInBits() >= totalDataCount * 8) {
			break;
		}
		buffer.put(QRCode.PAD0, 8);
		
		if (buffer.getLengthInBits() >= totalDataCount * 8) {
			break;
		}
		buffer.put(QRCode.PAD1, 8);
	}

	return QRCode.createBytes(buffer, rsBlocks);
};

QRCode.createBytes = function(buffer, rsBlocks) {

	var offset = 0;
	
	var maxDcCount = 0;
	var maxEcCount = 0;
	
	var dcdata = new Array(rsBlocks.length);
	var ecdata = new Array(rsBlocks.length);
	
	for (var r = 0; r < rsBlocks.length; r++) {

		var dcCount = rsBlocks[r].dataCount;
		var ecCount = rsBlocks[r].totalCount - dcCount;

		maxDcCount = Math.max(maxDcCount, dcCount);
		maxEcCount = Math.max(maxEcCount, ecCount);
		
		dcdata[r] = new Array(dcCount);
		
		for (var i = 0; i < dcdata[r].length; i++) {
			dcdata[r][i] = 0xff & buffer.buffer[i + offset];
		}
		offset += dcCount;
		
		var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
		var rawPoly = new QRPolynomial(dcdata[r], rsPoly.getLength() - 1);

		var modPoly = rawPoly.mod(rsPoly);
		ecdata[r] = new Array(rsPoly.getLength() - 1);
		for (var x = 0; x < ecdata[r].length; x++) {
            var modIndex = x + modPoly.getLength() - ecdata[r].length;
			ecdata[r][x] = (modIndex >= 0)? modPoly.get(modIndex) : 0;
		}

	}
	
	var totalCodeCount = 0;
	for (var y = 0; y < rsBlocks.length; y++) {
		totalCodeCount += rsBlocks[y].totalCount;
	}

	var data = new Array(totalCodeCount);
	var index = 0;

	for (var z = 0; z < maxDcCount; z++) {
		for (var s = 0; s < rsBlocks.length; s++) {
			if (z < dcdata[s].length) {
				data[index++] = dcdata[s][z];
			}
		}
	}

	for (var xx = 0; xx < maxEcCount; xx++) {
		for (var t = 0; t < rsBlocks.length; t++) {
			if (xx < ecdata[t].length) {
				data[index++] = ecdata[t][xx];
			}
		}
	}

	return data;

};

module.exports = QRCode;

}
};
const cache = {};
function require(name) {
  const id = name.replace(/^\.\//, '');
  if (!cache[id]) {
    const m = {exports: {}};
    cache[id] = m;
    factories[id](m, m.exports, require);
  }
  return cache[id].exports;
}
const QRCode = require('index');
const level = require('QRErrorCorrectLevel');
const ns = 'http://www.w3.org/2000/svg';
const el = (tag, className, content) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
};
const money = price => (Number(price)/100).toLocaleString('pt-BR', {style:'currency',currency:'BRL'});
function qrSvg(id) {
  const qr = new QRCode(-1, level.M);
  qr.addData('SB:' + id);
  qr.make();
  const full = qr.moduleCount + 8;
  const svg = document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox', '0 0 ' + full + ' ' + full);
  svg.setAttribute('shape-rendering','crispEdges');
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label','QR Code do produto');
  const bg = document.createElementNS(ns,'rect');
  bg.setAttribute('width',full); bg.setAttribute('height',full); bg.setAttribute('fill','#fff');
  const path = document.createElementNS(ns,'path');
  let d = '';
  for(let y=0; y<qr.moduleCount; y++) for(let x=0; x<qr.moduleCount; x++) {
    if(qr.modules[y][x]) d += 'M'+(x+4)+' '+(y+4)+'h1v1h-1z';
  }
  path.setAttribute('d',d); path.setAttribute('fill','#000');
  svg.append(bg,path);
  return svg;
}
// Vector PDF, generated locally. The QR payload is identical to the stock reader.
const mm = value => value * 72 / 25.4;
const num = value => Number(value.toFixed(3)).toString();
const cp1252 = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const cp1252Bytes = [128,130,131,132,133,134,135,136,137,138,139,140,142,145,146,147,148,149,150,151,152,153,154,155,156,158,159];
function pdfHex(text) {
  return Array.from(String(text).normalize('NFC'), ch=>{
    const n=ch.codePointAt(0), i=cp1252.indexOf(ch);
    return (n>=32&&n<=255?n:i>=0?cp1252Bytes[i]:63).toString(16).padStart(2,'0');
  }).join('');
}
function pdfText(text,x,y,size,bold=false){
  return 'BT /'+(bold?'F2':'F1')+' '+num(size)+' Tf 1 0 0 1 '+num(x)+' '+num(y)+' Tm <'+pdfHex(text)+'> Tj ET\n';
}
function approximateWidth(text,size) {
  return Array.from(String(text)).reduce((sum,ch)=>sum+(/[ilI1.,:;!'| ]/.test(ch)?0.28:/[MW@%]/.test(ch)?0.89:/[A-ZÀ-Þ]/.test(ch)?0.69:0.56),0)*size;
}
function wrapName(text, width, size) {
  const lines=[]; let line='';
  for(const word of String(text).trim().split(/\s+/)){
    const combined=line?line+' '+word:word;
    if(approximateWidth(combined,size)<=width){line=combined;continue;}
    if(line){lines.push(line);line='';}
    for(const ch of word) {
      if(line&&approximateWidth(line+ch,size)>width){lines.push(line);line='';}
      line+=ch;
    }
  }
  if(line)lines.push(line);
  return lines;
}
function labelContent(product,qr,x,top) {
  const width=mm(63),height=mm(34),bottom=top-height;
  let out='1 1 1 rg '+num(x)+' '+num(bottom)+' '+num(width)+' '+num(height)+' re f\n0.65 G 0.35 w '+num(x)+' '+num(bottom)+' '+num(width)+' '+num(height)+' re S\n0 g\n';
  const side=mm(25),step=side/(qr.moduleCount+8),ox=x+mm(2),oy=bottom+(height-side)/2;
  // Combine adjacent dark modules into horizontal runs to keep the file small.
  for(let y=0;y<qr.moduleCount;y++) {
    for(let start=0;start<qr.moduleCount;){
      if(!qr.modules[y][start]){start++;continue;}
      let end=start+1;while(end<qr.moduleCount&&qr.modules[y][end])end++;
      out+=num(ox+(start+4)*step)+' '+num(oy+(qr.moduleCount+3-y)*step)+' '+num((end-start)*step)+' '+num(step)+' re\n';
      start=end;
    }
  }
  out+='f\n';
  const tx=x+mm(29),textWidth=width-mm(31);
  let font=8,lines=wrapName(product.name,textWidth,font);
  while(lines.length>4&&font>6){font-=0.5;lines=wrapName(product.name,textWidth,font);}
  if(lines.length>4){lines=lines.slice(0,4);let last=lines[3];while(last&&approximateWidth(last+'…',font)>textWidth)last=last.slice(0,-1);lines[3]=last+'…';}
  out+=pdfText('Sempre Bella',tx,top-mm(6),8,true);
  lines.forEach((line,i)=>{out+=pdfText(line,tx,top-mm(11)-i*(font+1),font);});
  out+=pdfText(money(product.price),tx,bottom+mm(8),10,true);
  out+=pdfText(String(product.id).slice(0,8),tx,bottom+mm(3.8),7);
  return out;
}
function pdfBytes(products,copies) {
  if(!products.length||!Number.isInteger(copies)||copies<1||products.length*copies>300)throw Error('Quantidade inválida.');
  const pageWidth=mm(210),pageHeight=mm(297),labelWidth=mm(63),labelHeight=mm(34),gap=mm(1.5);
  const marginX=(pageWidth-3*labelWidth-2*gap)/2,marginY=(pageHeight-8*labelHeight-7*gap)/2;
  const streams=[];let page='',index=0;
  for(const product of products){
    const qr=new QRCode(-1,level.M);qr.addData('SB:'+String(product.id));qr.make();
    for(let copy=0;copy<copies;copy++){
      const slot=index%24;
      if(slot===0&&index>0){streams.push(page);page='';}
      const col=slot%3,row=Math.floor(slot/3);
      page+=labelContent(product,qr,marginX+col*(labelWidth+gap),pageHeight-marginY-row*(labelHeight+gap));
      index++;
    }
  }
  if(page)streams.push(page);
  const objects=['','<< /Type /Catalog /Pages 2 0 R >>','',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
  const kids=[];
  for(const stream of streams){
    const pageId=objects.length,contentId=pageId+1;
    kids.push(pageId+' 0 R');
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+num(pageWidth)+' '+num(pageHeight)+'] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+contentId+' 0 R >>');
    objects.push('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');
  }
  objects[2]='<< /Type /Pages /Count '+kids.length+' /Kids ['+kids.join(' ')+'] >>';
  let pdf='%PDF-1.4\n';const offsets=[0];
  for(let i=1;i<objects.length;i++){offsets.push(pdf.length);pdf+=i+' 0 obj\n'+objects[i]+'\nendobj\n';}
  const xref=pdf.length;
  pdf+='xref\n0 '+objects.length+'\n0000000000 65535 f \n';
  for(let i=1;i<objects.length;i++)pdf+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';
  pdf+='trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  return Uint8Array.from(pdf,ch=>ch.charCodeAt(0));
}

let dialog;
function makeLabel(product) {
  const label = el('div','sb-qr-label');
  const info = el('div','sb-qr-info');
  info.append(el('strong','sb-qr-brand','Sempre Bella'),el('span','sb-qr-name',product.name),el('strong','sb-qr-price',money(product.price)),el('small','sb-qr-sku',String(product.id).slice(0,8)));
  label.append(qrSvg(String(product.id)),info);
  return label;
}
function open(products) {
  const list = Array.from(new Map(products.filter(p=>p && p.id).map(p=>[String(p.id),p])).values());
  if(!list.length) return;
  if(dialog && dialog.open) dialog.close();
  if(dialog) dialog.remove();
  dialog=el('dialog','sb-qr-dialog');
  dialog.setAttribute('aria-labelledby','sb-qr-title');
  const top=el('div','sb-qr-top');
  const title=el('h2','',list.length===1?'Etiqueta QR Code':'Etiquetas QR Code em lote');
  title.id='sb-qr-title';
  const close=el('button','sb-qr-close','×');
  close.type='button'; close.setAttribute('aria-label','Fechar');
  close.onclick=()=>dialog.close();
  top.append(title,close);
  const description=el('p','sb-qr-desc',list.length===1?list[0].name:list.length+' produtos selecionados');
  const preview=el('div','sb-qr-preview');
  preview.append(makeLabel(list[0]));
  const label=el('label','sb-qr-qty-label',list.length===1?'Quantidade de etiquetas':'Etiquetas por produto');
  const qty=el('input','sb-qr-qty');
  qty.id='sb-qr-qty'; qty.type='number'; qty.min='1'; qty.max=String(Math.max(1,Math.floor(300/list.length))); qty.step='1'; qty.value='1'; qty.inputMode='numeric';
  label.htmlFor=qty.id; label.append(qty);
  const count=el('p','sb-qr-count');
  const print=el('button','sb-qr-print','Imprimir etiquetas');
  print.type='button';
  const download=el('button','sb-qr-download','Baixar PDF');
  download.type='button';
  const cancel=el('button','sb-qr-cancel','Cancelar');
  cancel.type='button'; cancel.onclick=()=>dialog.close();
  const feedback=el('div','sb-qr-feedback');
  feedback.setAttribute('role','status');
  const instructions=el('p','sb-qr-instructions','No celular, escolha Imprimir no menu de compartilhamento.');
  const ready=el('div','sb-qr-ready');
  ready.hidden=true;
  const openPdf=el('a','sb-qr-pdf-link','Abrir PDF');
  openPdf.target='_blank';openPdf.rel='noopener noreferrer';
  const savePdf=el('a','sb-qr-pdf-link','Salvar PDF');
  ready.append(openPdf,savePdf);
  let prepared=null;
  function release(){
    // Keep an opened PDF available while the device's print/share sheet is active.
    if(prepared){const old=prepared.url;setTimeout(()=>URL.revokeObjectURL(old),300000);prepared=null;}
  }
  function update() {
    const n=Number(qty.value), total=n*list.length;
    const valid=Number.isInteger(n)&&n>=1&&total<=300;
    count.textContent=valid?total+' etiqueta(s) · Papel A4':'Escolha uma quantidade entre 1 e '+qty.max+' (máximo de 300 etiquetas por impressão).';
    print.disabled=download.disabled=!valid;
    release();ready.hidden=true;feedback.textContent='';
  }
  function prepare(){
    const n=Number(qty.value);
    if(!Number.isInteger(n)||n<1||n*list.length>300)return null;
    if(prepared&&prepared.n===n)return prepared;
    release();
    const bytes=pdfBytes(list,n);
    const filename=list.length===1?'etiqueta-'+String(list[0].id).slice(0,8).replace(/[^a-z0-9-]/gi,'')+'.pdf':'etiquetas-sempre-bella.pdf';
    const blob=new Blob([bytes],{type:'application/pdf'});
    const url=URL.createObjectURL(blob);
    prepared={n,blob,url,filename};
    openPdf.href=url;savePdf.href=url;savePdf.download=filename;ready.hidden=false;
    feedback.textContent='PDF pronto para imprimir.';
    return prepared;
  }
  qty.addEventListener('input',update);
  print.onclick=()=>{
    try {
      const doc=prepare();if(!doc)return;
      // iPhone/iPad: use the native share sheet rather than printing an open dialog.
      let file=null;
      if(typeof File==='function')file=new File([doc.blob],doc.filename,{type:'application/pdf'});
      let canShare=false;
      try{canShare=!!file&&typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[file]});}catch{}
      if(canShare){
        feedback.textContent='No compartilhamento, selecione Imprimir.';
        navigator.share({files:[file],title:'Etiquetas Sempre Bella'}).catch(err=>{
          if(err.name!=='AbortError')feedback.textContent='Não foi possível abrir o compartilhamento. Toque em Abrir PDF.';
        });
      }else{
        window.open(doc.url,'_blank','noopener,noreferrer');
        feedback.textContent='Use a opção Imprimir do PDF. Se não abrir, toque em Abrir PDF abaixo.';
      }
    } catch(err){feedback.textContent='Não foi possível gerar o PDF. Tente novamente.';console.error(err);}
  };
  download.onclick=()=>{
    try{const doc=prepare();if(doc)savePdf.click();}
    catch(err){feedback.textContent='Não foi possível gerar o PDF. Tente novamente.';console.error(err);}
  };
  const actions=el('div','sb-qr-actions');
  actions.append(cancel,download,print);
  dialog.append(top,description,preview,label,count,instructions,actions,feedback,ready);
  document.body.append(dialog);
  const currentDialog=dialog;
  currentDialog.addEventListener('close',()=>{release();currentDialog.remove();if(dialog===currentDialog)dialog=null;});
  update();
  dialog.showModal();
}
const catalogPhotos={
  "17526291": [
    "/JE-Beauty-Professional/catalog-photos/065-lip-gloss.webp"
  ],
  "36581442": [
    "/JE-Beauty-Professional/catalog-photos/013-cilios-decemars-5d-marrom.webp"
  ],
  "91855fce": [
    "/JE-Beauty-Professional/catalog-photos/094-pote-volia-c-tampa.webp"
  ],
  "ab41707c": [
    "/JE-Beauty-Professional/catalog-photos/097-po-adstringente.webp"
  ],
  "e05979d3": [
    "/JE-Beauty-Professional/catalog-photos/074-pau-de-laranjeira.webp"
  ],
  "dfb1940a": [
    "/JE-Beauty-Professional/catalog-photos/074-pau-de-laranjeira.webp"
  ],
  "982344f2": [
    "/JE-Beauty-Professional/catalog-photos/004-alcool-70.webp"
  ],
  "522ce89e": [
    "/JE-Beauty-Professional/catalog-photos/046-esmalte-em-gel-real-love.webp"
  ],
  "35bf2080": [
    "/JE-Beauty-Professional/catalog-photos/045-esmalte-em-gel-daffu.webp"
  ],
  "bd043cdc": [
    "/JE-Beauty-Professional/catalog-photos/062-kit-pincel-real-love.webp"
  ],
  "4ca15bfd": [
    "/JE-Beauty-Professional/catalog-photos/087-pincel-mandala.webp"
  ],
  "37a3c309": [
    "/JE-Beauty-Professional/catalog-photos/098-refil-gel-de-alongamento-real-love.webp"
  ],
  "f230b73b": [
    "/JE-Beauty-Professional/catalog-photos/098-refil-gel-de-alongamento-real-love.webp"
  ],
  "9e15eb78": [
    "/JE-Beauty-Professional/catalog-photos/098-refil-gel-de-alongamento-real-love.webp"
  ],
  "feb15427": [
    "/JE-Beauty-Professional/catalog-photos/054-gel-de-alongamento-solido.webp"
  ],
  "e4ba304e": [
    "/JE-Beauty-Professional/catalog-photos/053-gel-de-alongamento-solido-caixa.webp"
  ],
  "141b1986": [
    "/JE-Beauty-Professional/catalog-photos/071-mini-lixa-honey.webp"
  ],
  "5b3c7836": [
    "/JE-Beauty-Professional/catalog-photos/072-oleo-hidratante-de-cuticula.webp"
  ],
  "a8416c90": [
    "/JE-Beauty-Professional/catalog-photos/058-gloss-guarda-chuva.webp"
  ],
  "5dfab609": [
    "/JE-Beauty-Professional/catalog-photos/056-gel-de-sobrancelha-tipo-rimel.webp"
  ],
  "3b6ba708": [
    "/JE-Beauty-Professional/catalog-photos/055-gel-de-sobrancelha-tipo-pasta.webp"
  ],
  "8a1d98fc": [
    "/JE-Beauty-Professional/catalog-photos/076-pele-de-treino-lisa.webp"
  ],
  "b76e39d1": [
    "/JE-Beauty-Professional/catalog-photos/075-pele-de-treino-com-rosto.webp"
  ],
  "5ca78568": [
    "/JE-Beauty-Professional/catalog-photos/101-rolo-para-maca.webp"
  ],
  "43e75789": [
    "/JE-Beauty-Professional/catalog-photos/006-anel-descartavel-batoque-branco.webp"
  ],
  "9f764326": [
    "/JE-Beauty-Professional/catalog-photos/007-anel-descartavel-batoque-rosa.webp"
  ],
  "dda8c747": [
    "/JE-Beauty-Professional/catalog-photos/038-dappen-daffu.webp"
  ],
  "ce270a1c": [
    "/JE-Beauty-Professional/catalog-photos/039-dappen-hello-mini.webp"
  ],
  "7fca1338": [
    "/JE-Beauty-Professional/catalog-photos/044-escovinha-de-cilios.webp"
  ],
  "faf336fe": [
    "/JE-Beauty-Professional/catalog-photos/086-pincel-de-gloss.webp"
  ],
  "f3d54cf5": [
    "/JE-Beauty-Professional/catalog-photos/070-microbrush.webp"
  ],
  "dfe47c56": [
    "/JE-Beauty-Professional/catalog-photos/005-algodao-naty.webp"
  ],
  "4f869c1e": [
    "/JE-Beauty-Professional/catalog-photos/091-pinca-para-cilios-curva-daffu.webp"
  ],
  "aff9320e": [
    "/JE-Beauty-Professional/catalog-photos/088-pinca-chanfrada-hello-mini.webp"
  ],
  "8b391c84": [
    "/JE-Beauty-Professional/catalog-photos/093-pinca-reta-mey.webp"
  ],
  "3ae4cc4b": [
    "/JE-Beauty-Professional/catalog-photos/089-pinca-l-daffu.webp"
  ],
  "e100c037": [
    "/JE-Beauty-Professional/catalog-photos/090-pinca-l-fada-color.webp"
  ],
  "17a1ae6e": [
    "/JE-Beauty-Professional/catalog-photos/051-frasco-borrifador-pisseta.webp"
  ],
  "e429035a": [
    "/JE-Beauty-Professional/catalog-photos/052-frasco-plastico.webp"
  ],
  "cd37b213": [
    "/JE-Beauty-Professional/catalog-photos/049-fita-micropore-branca.webp"
  ],
  "fd093273": [
    "/JE-Beauty-Professional/catalog-photos/050-fita-micropore-rosa.webp"
  ],
  "2becbd3e": [
    "/JE-Beauty-Professional/catalog-photos/009-bandagem-colorida-p.webp"
  ],
  "e74eb687": [
    "/JE-Beauty-Professional/catalog-photos/010-bandagem-preta-g.webp"
  ],
  "9aa80048": [
    "/JE-Beauty-Professional/catalog-photos/037-cola-salon.webp"
  ],
  "0b068ca4": [
    "/JE-Beauty-Professional/catalog-photos/063-lapis-marrom-hello-mini.webp"
  ],
  "2120ded8": [
    "/JE-Beauty-Professional/catalog-photos/064-lapis-preto-art-cosmetico.webp"
  ],
  "378fdc23": [
    "/JE-Beauty-Professional/catalog-photos/073-pads.webp"
  ],
  "5bdebcaf": [
    "/JE-Beauty-Professional/catalog-photos/095-prep-baractericida.webp"
  ],
  "ae0dd417": [
    "/JE-Beauty-Professional/catalog-photos/022-cilios-fadvan-y.webp"
  ],
  "b38541c7": [
    "/JE-Beauty-Professional/catalog-photos/018-cilios-fadvan-3d.webp"
  ],
  "10c96eeb": [
    "/JE-Beauty-Professional/catalog-photos/019-cilios-fadvan-4d.webp"
  ],
  "3be38604": [
    "/JE-Beauty-Professional/catalog-photos/020-cilios-fadvan-5d.webp"
  ],
  "0597ca40": [
    "/JE-Beauty-Professional/catalog-photos/021-cilios-fadvan-6d.webp"
  ],
  "4ba3adfa": [
    "/JE-Beauty-Professional/catalog-photos/035-cilios-seda-real-love-20p.webp"
  ],
  "da4c1a5e": [
    "/JE-Beauty-Professional/catalog-photos/033-cilios-seda-real-love-12p.webp",
    "/JE-Beauty-Professional/catalog-photos/034-cilios-seda-real-love-12p.webp"
  ],
  "ffa82d4c": [
    "/JE-Beauty-Professional/catalog-photos/032-cilios-seda-hello-mini-20p.webp"
  ],
  "2f1dab53": [
    "/JE-Beauty-Professional/catalog-photos/031-cilios-seda-daffu-p-20p.webp"
  ],
  "2ff6a192": [
    "/JE-Beauty-Professional/catalog-photos/029-cilios-seda-daffu-marrom-g.webp"
  ],
  "d620699a": [
    "/JE-Beauty-Professional/catalog-photos/030-cilios-seda-daffu-marrom-p.webp"
  ],
  "361cf29d": [
    "/JE-Beauty-Professional/catalog-photos/027-cilios-para-treino.webp"
  ],
  "1438501a": [
    "/JE-Beauty-Professional/catalog-photos/066-locao-facial.webp"
  ],
  "10b0a833": [
    "/JE-Beauty-Professional/catalog-photos/048-espuma-facial.webp"
  ],
  "325eea52": [
    "/JE-Beauty-Professional/catalog-photos/057-gilete-lamina.webp"
  ],
  "2235f483": [
    "/JE-Beauty-Professional/catalog-photos/069-mascara-descartavel-rosa.webp"
  ],
  "168b190b": [
    "/JE-Beauty-Professional/catalog-photos/067-luva-descartavel-preta.webp"
  ],
  "e44afbe6": [
    "/JE-Beauty-Professional/catalog-photos/099-removedor-de-henna-menela.webp"
  ],
  "4bb97420": [
    "/JE-Beauty-Professional/catalog-photos/100-removedor-de-henna-niraj.webp"
  ],
  "b97c616b": [
    "/JE-Beauty-Professional/catalog-photos/096-pump.webp"
  ],
  "12e810e0": [
    "/JE-Beauty-Professional/catalog-photos/043-dosador-de-acetona.webp"
  ],
  "7935b49a": [
    "/JE-Beauty-Professional/catalog-photos/059-henna-la-benig-2-5g.webp"
  ],
  "b057fcf5": [
    "/JE-Beauty-Professional/catalog-photos/061-henna-menela-2-5g.webp"
  ],
  "f1857737": [
    "/JE-Beauty-Professional/catalog-photos/041-dermografo-sem-fio-a753b.webp",
    "/JE-Beauty-Professional/catalog-photos/040-dermografo-sem-fio-a753b-1.webp"
  ],
  "140af19c": [
    "/JE-Beauty-Professional/catalog-photos/003-agulhas-easy-click.webp",
    "/JE-Beauty-Professional/catalog-photos/002-agulhas-easy-click-1.webp"
  ],
  "5997d94f": [
    "/JE-Beauty-Professional/catalog-photos/079-pigmento-dermink-cafe-10-ml.webp"
  ],
  "4f446ce7": [
    "/JE-Beauty-Professional/catalog-photos/080-pigmento-dermink-cafe-5-ml.webp"
  ],
  "3072cd2d": [
    "/JE-Beauty-Professional/catalog-photos/078-pigmento-dermink-avela-5ml.webp"
  ],
  "b50b2586": [
    "/JE-Beauty-Professional/catalog-photos/084-pigmento-dermink-expresso-5ml.webp"
  ],
  "27d6a7a0": [
    "/JE-Beauty-Professional/catalog-photos/083-pigmento-dermink-expresso-10-ml.webp"
  ],
  "26384ac7": [
    "/JE-Beauty-Professional/catalog-photos/081-pigmento-dermink-caliente-5-ml.webp"
  ],
  "765f7145": [
    "/JE-Beauty-Professional/catalog-photos/085-pigmento-dermink-me-gusta-5-ml.webp"
  ],
  "09066d26": [
    "/JE-Beauty-Professional/catalog-photos/082-pigmento-dermink-desejo-5-ml.webp"
  ],
  "73c18bcb": [
    "/JE-Beauty-Professional/catalog-photos/008-anestesico-para-micro-15g.webp"
  ],
  "d0330cee": [
    "/JE-Beauty-Professional/catalog-photos/036-cola-de-extensao-bad-pink.webp"
  ],
  "363f5898": [
    "/JE-Beauty-Professional/catalog-photos/017-cilios-decemars-y.webp"
  ],
  "7e4106e3": [
    "/JE-Beauty-Professional/catalog-photos/017-cilios-decemars-y.webp"
  ],
  "236c11aa": [
    "/JE-Beauty-Professional/catalog-photos/011-cilios-decemars-3d.webp"
  ],
  "22957d43": [
    "/JE-Beauty-Professional/catalog-photos/012-cilios-decemars-4d.webp"
  ],
  "fc54036b": [
    "/JE-Beauty-Professional/catalog-photos/014-cilios-decemars-5d.webp"
  ],
  "efee8280": [
    "/JE-Beauty-Professional/catalog-photos/016-cilios-decemars-6d.webp"
  ],
  "23667f48": [
    "/JE-Beauty-Professional/catalog-photos/015-cilios-decemars-6d-fox.webp"
  ],
  "7960b5ac": [
    "/JE-Beauty-Professional/catalog-photos/026-cilios-nagaraku-y.webp"
  ],
  "36d8014f": [
    "/JE-Beauty-Professional/catalog-photos/023-cilios-nagaraku-3d.webp"
  ],
  "587f87b7": [
    "/JE-Beauty-Professional/catalog-photos/024-cilios-nagaraku-4d.webp"
  ],
  "4d8ad0cb": [
    "/JE-Beauty-Professional/catalog-photos/025-cilios-nagaraku-5d.webp"
  ],
  "85c50275": [
    "/JE-Beauty-Professional/catalog-photos/068-maria-sasha-5d.webp"
  ]
};
function photos(product) {
  let extra=product.photos;
  try{if(typeof extra==='string')extra=JSON.parse(extra)}catch{extra=[]}
  const candidates=[product.image,...(Array.isArray(extra)?extra:[]),...(catalogPhotos[String(product.id||'').slice(0,8)]||[])];
  return [...new Set(candidates.filter(s=>typeof s==='string'&&s).map(s=>s.startsWith('/api/images/')?(window.JE_PAGES?.apiOrigin||'')+s:s))];
}
function photoError(img,product) {
  const candidates=photos(product);
  const next=candidates.indexOf(img.getAttribute('src'))+1;
  if(next>0&&next<candidates.length){img.src=candidates[next];return;}
  img.hidden=true;
}
window.SBPrintLabels=Object.freeze({open,photo:product=>photos(product)[0]||'',photoError});
})();
